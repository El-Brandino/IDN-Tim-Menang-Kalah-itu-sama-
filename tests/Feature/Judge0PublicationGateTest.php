<?php

namespace Tests\Feature;

use App\Models\Challenge;
use App\Models\Chapter;
use App\Models\Course;
use App\Models\Lesson;
use App\Services\Judge0HealthCheckService;
use App\Services\Judge0PublicationGate;
use Database\Seeders\CourseSeeder;
use Database\Seeders\PythonChallengeSeeder;
use Illuminate\Foundation\Testing\LazilyRefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Http;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class Judge0PublicationGateTest extends TestCase
{
    use LazilyRefreshDatabase;

    /** @return array<string, array{array<string, bool>, string}> */
    public static function blockedGateConfigurations(): array
    {
        return [
            'runner disabled' => [
                ['judge0.enabled' => false, 'judge0.verified' => false],
                'disabled',
            ],
            'runner unverified' => [
                ['judge0.enabled' => true, 'judge0.verified' => false],
                'unverified',
            ],
        ];
    }

    /** @param array<string, bool> $configuration */
    #[DataProvider('blockedGateConfigurations')]
    public function test_gate_blocks_without_http_requests_until_the_runner_is_enabled_and_verified(array $configuration, string $expectedStatus): void
    {
        config($configuration);
        Http::preventStrayRequests();

        $result = app(Judge0PublicationGate::class)->assess();

        $this->assertFalse($result['ready']);
        $this->assertSame($expectedStatus, $result['status']);
        Http::assertNothingSent();
    }

    public function test_gate_uses_a_fresh_health_check_instead_of_a_cached_healthy_result(): void
    {
        config(['judge0.enabled' => true, 'judge0.verified' => true]);
        $healthy = true;
        Http::preventStrayRequests();
        Http::fake(function (Request $request) use (&$healthy) {
            if (str_starts_with($request->url(), 'https://ce.judge0.com/languages/71')) {
                return $healthy
                    ? Http::response(['id' => 71])
                    : Http::response(['detail' => 'private upstream detail'], 502);
            }

            return null;
        });
        $this->assertTrue(app(Judge0HealthCheckService::class)->check()['healthy']);

        $healthy = false;
        $result = app(Judge0PublicationGate::class)->assess();

        $this->assertFalse($result['ready']);
        $this->assertSame('provider_error', $result['status']);
        Http::assertNotSent(fn (Request $request): bool => str_contains($request->url(), '/submissions'));
    }

    public function test_gate_runs_a_real_python_probe_and_allows_publication_when_output_matches(): void
    {
        config(['judge0.enabled' => true, 'judge0.verified' => true, 'judge0.poll_interval_microseconds' => 0]);
        $this->fakeJudge0Probe();
        app(CourseSeeder::class)->run();

        $result = app(Judge0PublicationGate::class)->assess();

        $this->assertTrue($result['ready']);
        $this->assertSame('verified', $result['status']);

        app(PythonChallengeSeeder::class)->run();

        $lessonIds = $this->pythonLessonIds();
        $this->assertSame(10, Challenge::query()->whereIn('lesson_id', $lessonIds)->where('is_published', true)->count());
        Http::assertSent(fn (Request $request): bool => str_starts_with($request->url(), 'https://ce.judge0.com/submissions?')
            && ($request->data()['source_code'] ?? null) === Judge0PublicationGate::PROBE_SOURCE
            && ($request->data()['language_id'] ?? null) === 71);
    }

    /** @return array<string, array{array<string, mixed>}> */
    public static function rejectedProbeResults(): array
    {
        return [
            'accepted with wrong output' => [
                [
                    'status' => ['id' => 3, 'description' => 'Accepted'],
                    'stdout' => "not-the-probe\n",
                ],
            ],
            'provider reports time limit exceeded' => [
                [
                    'status' => ['id' => 5, 'description' => 'Time Limit Exceeded'],
                ],
            ],
            'accepted without stdout' => [
                [
                    'status' => ['id' => 3, 'description' => 'Accepted'],
                ],
            ],
        ];
    }

    /** @param array<string, mixed> $probeResult */
    #[DataProvider('rejectedProbeResults')]
    public function test_gate_blocks_publication_and_seeder_keeps_challenges_unpublished_when_probe_result_is_rejected(array $probeResult): void
    {
        config(['judge0.enabled' => true, 'judge0.verified' => true, 'judge0.poll_interval_microseconds' => 0]);
        Http::preventStrayRequests();
        Http::fake(function (Request $request) use ($probeResult) {
            if (str_starts_with($request->url(), 'https://ce.judge0.com/languages/71')) {
                return Http::response(['id' => 71]);
            }
            if (str_starts_with($request->url(), 'https://ce.judge0.com/submissions?')
                && ($request->data()['source_code'] ?? null) === Judge0PublicationGate::PROBE_SOURCE) {
                return Http::response(['token' => 'probe-token'], 201);
            }
            if (str_starts_with($request->url(), 'https://ce.judge0.com/submissions/probe-token')) {
                return Http::response($probeResult);
            }

            return null;
        });
        app(CourseSeeder::class)->run();

        $result = app(Judge0PublicationGate::class)->assess();

        $this->assertFalse($result['ready']);
        $this->assertSame('probe_failed', $result['status']);

        app(PythonChallengeSeeder::class)->run();

        $lessonIds = $this->pythonLessonIds();
        $this->assertSame(10, Challenge::query()->whereIn('lesson_id', $lessonIds)->count());
        $this->assertSame(0, Challenge::query()->whereIn('lesson_id', $lessonIds)->where('is_published', true)->count());
    }

    /** @return array<string, array{int, string}> */
    public static function rejectedProbeSubmissionStatuses(): array
    {
        return [
            'server error' => [500, 'runner_provider_error'],
            'rate limited' => [429, 'runner_provider_error'],
            'credentials rejected' => [401, 'runner_authentication_failure'],
        ];
    }

    #[DataProvider('rejectedProbeSubmissionStatuses')]
    public function test_gate_blocks_publication_when_the_probe_submission_is_rejected_by_the_provider(int $providerStatus, string $errorCode): void
    {
        config(['judge0.enabled' => true, 'judge0.verified' => true, 'judge0.poll_interval_microseconds' => 0]);
        Http::preventStrayRequests();
        Http::fake(function (Request $request) use ($providerStatus) {
            if (str_starts_with($request->url(), 'https://ce.judge0.com/languages/71')) {
                return Http::response(['id' => 71]);
            }
            if (str_starts_with($request->url(), 'https://ce.judge0.com/submissions?')
                && ($request->data()['source_code'] ?? null) === Judge0PublicationGate::PROBE_SOURCE) {
                return Http::response(['detail' => 'private provider details'], $providerStatus);
            }

            return null;
        });
        app(CourseSeeder::class)->run();

        $result = app(Judge0PublicationGate::class)->assess();

        $this->assertFalse($result['ready']);
        $this->assertSame($errorCode, $result['status']);
        Http::assertNotSent(fn (Request $request): bool => str_contains($request->url(), '/submissions/probe-token'));

        app(PythonChallengeSeeder::class)->run();

        $lessonIds = $this->pythonLessonIds();
        $this->assertSame(10, Challenge::query()->whereIn('lesson_id', $lessonIds)->count());
        $this->assertSame(0, Challenge::query()->whereIn('lesson_id', $lessonIds)->where('is_published', true)->count());
    }

    public function test_gate_blocks_publication_when_the_probe_poll_response_is_malformed(): void
    {
        config(['judge0.enabled' => true, 'judge0.verified' => true, 'judge0.poll_interval_microseconds' => 0]);
        Http::preventStrayRequests();
        Http::fake(function (Request $request) {
            if (str_starts_with($request->url(), 'https://ce.judge0.com/languages/71')) {
                return Http::response(['id' => 71]);
            }
            if (str_starts_with($request->url(), 'https://ce.judge0.com/submissions?')
                && ($request->data()['source_code'] ?? null) === Judge0PublicationGate::PROBE_SOURCE) {
                return Http::response(['token' => 'probe-token'], 201);
            }
            if (str_starts_with($request->url(), 'https://ce.judge0.com/submissions/probe-token')) {
                return Http::response(['state' => 'not a Judge0 status']);
            }

            return null;
        });
        app(CourseSeeder::class)->run();

        $result = app(Judge0PublicationGate::class)->assess();

        $this->assertFalse($result['ready']);
        $this->assertSame('runner_unexpected_response', $result['status']);

        app(PythonChallengeSeeder::class)->run();

        $lessonIds = $this->pythonLessonIds();
        $this->assertSame(10, Challenge::query()->whereIn('lesson_id', $lessonIds)->count());
        $this->assertSame(0, Challenge::query()->whereIn('lesson_id', $lessonIds)->where('is_published', true)->count());
    }

    public function test_reseeding_unpublishes_previously_published_challenges_when_the_probe_stops_passing(): void
    {
        config(['judge0.enabled' => true, 'judge0.verified' => true, 'judge0.poll_interval_microseconds' => 0]);
        $probePasses = true;
        Http::preventStrayRequests();
        Http::fake(function (Request $request) use (&$probePasses) {
            if (str_starts_with($request->url(), 'https://ce.judge0.com/languages/71')) {
                return Http::response(['id' => 71]);
            }
            if (str_starts_with($request->url(), 'https://ce.judge0.com/submissions?')
                && ($request->data()['source_code'] ?? null) === Judge0PublicationGate::PROBE_SOURCE) {
                return Http::response(['token' => 'probe-token'], 201);
            }
            if (str_starts_with($request->url(), 'https://ce.judge0.com/submissions/probe-token')) {
                return Http::response([
                    'status' => ['id' => 3, 'description' => 'Accepted'],
                    'stdout' => $probePasses ? Judge0PublicationGate::PROBE_EXPECTED_OUTPUT."\n" : "unexpected\n",
                ]);
            }

            return null;
        });
        app(CourseSeeder::class)->run();
        app(PythonChallengeSeeder::class)->run();
        $lessonIds = $this->pythonLessonIds();
        $challengeIds = Challenge::query()->whereIn('lesson_id', $lessonIds)->orderBy('id')->pluck('id')->all();
        $this->assertSame(10, Challenge::query()->whereIn('id', $challengeIds)->where('is_published', true)->count());

        $probePasses = false;
        app(PythonChallengeSeeder::class)->run();

        $this->assertSame($challengeIds, Challenge::query()->whereIn('lesson_id', $lessonIds)->orderBy('id')->pluck('id')->all());
        $this->assertSame(0, Challenge::query()->whereIn('id', $challengeIds)->where('is_published', true)->count());
    }

    /** @return Collection<int, int> */
    private function pythonLessonIds(): Collection
    {
        $python = Course::query()->where('slug', 'python')->firstOrFail();

        return Lesson::query()
            ->whereIn('chapter_id', Chapter::query()->where('course_id', $python->id)->pluck('id'))
            ->pluck('id');
    }
}
