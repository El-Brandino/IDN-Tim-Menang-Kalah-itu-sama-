<?php

namespace Tests\Feature;

use App\Models\Challenge;
use App\Models\Course;
use App\Models\User;
use Database\Seeders\CourseSeeder;
use Database\Seeders\PythonChallengeSeeder;
use Illuminate\Foundation\Testing\LazilyRefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class CodingChallengeTest extends TestCase
{
    use LazilyRefreshDatabase;

    public function test_challenges_stay_unpublished_until_judge0_is_enabled(): void
    {
        config(['judge0.enabled' => true, 'judge0.verified' => false]);
        app(CourseSeeder::class)->run();
        app(PythonChallengeSeeder::class)->run();

        $challenge = Challenge::query()->where('title', 'Restore the energy cell')->firstOrFail();
        $this->assertFalse($challenge->is_published);
        $this->actingAs(User::factory()->create())
            ->getJson("/api/challenges/{$challenge->id}")
            ->assertServiceUnavailable()
            ->assertJsonPath('error_code', 'runner_unverified');
    }

    public function test_challenges_stay_unpublished_when_the_verified_runner_is_unhealthy(): void
    {
        config(['judge0.enabled' => true, 'judge0.verified' => true]);
        Http::preventStrayRequests();
        Http::fake(['https://ce.judge0.com/languages/71' => Http::response(['detail' => 'origin error'], 502)]);
        app(CourseSeeder::class)->run();
        app(PythonChallengeSeeder::class)->run();

        $challenge = Challenge::query()->where('title', 'Restore the energy cell')->firstOrFail();
        $this->assertFalse($challenge->is_published);
    }

    public function test_challenge_data_requires_authentication_and_does_not_expose_test_cases(): void
    {
        $challenge = $this->seedFirstChallenge();
        $this->getJson("/api/challenges/{$challenge->id}")->assertUnauthorized();

        $this->actingAs(User::factory()->create())
            ->getJson("/api/challenges/{$challenge->id}")
            ->assertOk()
            ->assertJsonPath('data.title', 'Restore the energy cell')
            ->assertJsonPath('data.progress.completed', false)
            ->assertDontSee('expected_output')
            ->assertDontSee('input_data');
    }

    public function test_run_validates_source_code_and_saves_successful_progress_and_xp_once(): void
    {
        $challenge = $this->seedFirstChallenge();
        $user = User::factory()->create();
        Http::preventStrayRequests();
        Http::fake(function (Request $request) {
            if (str_contains($request->url(), '/languages/')) {
                return Http::response(['id' => 71]);
            }
            if (str_contains($request->url(), '/submissions?')) {
                return Http::response(['token' => 'judge-token'], 201);
            }

            return Http::response(['status' => ['id' => 3, 'description' => 'Accepted'], 'stdout' => "75\n", 'time' => '0.01']);
        });

        $this->actingAs($user)->postJson("/api/challenges/{$challenge->id}/run", ['source_code' => ''])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('source_code');

        $response = $this->postJson("/api/challenges/{$challenge->id}/run", ['source_code' => "energy = 75\nprint(energy)"]);
        $response->assertOk()
            ->assertJsonPath('execution_status', 'accepted')
            ->assertJsonPath('passed_tests', 2)
            ->assertJsonPath('challenge_completed', true)
            ->assertJsonPath('xp_earned', 40)
            ->assertJsonPath('output', '75');

        $this->postJson("/api/challenges/{$challenge->id}/run", ['source_code' => "energy = 75\nprint(energy)"])
            ->assertOk()
            ->assertJsonPath('xp_earned', 0);

        $this->assertSame(40, $user->fresh()->xp);
        $this->assertDatabaseHas('user_challenge_progress', [
            'user_id' => $user->id,
            'challenge_id' => $challenge->id,
            'status' => 'completed',
            'attempts' => 2,
            'best_score' => 100,
        ]);
        $this->assertDatabaseHas('submissions', [
            'user_id' => $user->id,
            'challenge_id' => $challenge->id,
            'execution_status' => 'accepted',
            'passed_tests' => 2,
            'total_tests' => 2,
        ]);
        $this->assertDatabaseHas('user_course_progress', [
            'user_id' => $user->id,
            'progress_percentage' => 12,
        ]);
        Http::assertSent(fn (Request $request): bool => str_contains($request->url(), '/submissions?')
            && $request->isJson()
            && $request->data()['enable_network'] === false
            && (float) $request->data()['cpu_time_limit'] === 2.0
            && $request->data()['memory_limit'] === 128000);
    }

    public function test_wrong_answer_does_not_unlock_quest_and_hidden_test_details_are_not_returned(): void
    {
        $challenge = $this->seedFirstChallenge();
        $user = User::factory()->create();
        Http::preventStrayRequests();
        Http::fake(function (Request $request) {
            if (str_contains($request->url(), '/languages/')) {
                return Http::response(['id' => 71]);
            }
            if (str_contains($request->url(), '/submissions?')) {
                return Http::response(['token' => 'judge-token'], 201);
            }

            return Http::response(['status' => ['id' => 3, 'description' => 'Accepted'], 'stdout' => "0\n"], 200);
        });

        $this->actingAs($user)->postJson("/api/challenges/{$challenge->id}/run", ['source_code' => 'print(0)'])
            ->assertOk()
            ->assertJsonPath('execution_status', 'wrong_answer')
            ->assertJsonPath('challenge_completed', false)
            ->assertJsonPath('passed_tests', 0)
            ->assertJsonPath('error_message', 'The output did not match the expected result.')
            ->assertDontSee('75')
            ->assertDontSee('expected_output');

        $this->assertSame(0, $user->fresh()->xp);
        $this->assertDatabaseHas('user_challenge_progress', ['user_id' => $user->id, 'challenge_id' => $challenge->id, 'attempts' => 1]);
    }

    public function test_execution_service_failure_is_recorded_and_rate_limited_endpoint_stays_protected(): void
    {
        $challenge = $this->seedFirstChallenge();
        Http::preventStrayRequests();
        Http::fake(function (Request $request) {
            if (str_contains($request->url(), '/languages/')) {
                return Http::response(['id' => 71]);
            }

            throw new ConnectionException('offline');
        });

        $this->postJson("/api/challenges/{$challenge->id}/run", ['source_code' => 'print(1)'])->assertUnauthorized();
        $this->actingAs(User::factory()->create())
            ->postJson("/api/challenges/{$challenge->id}/run", ['source_code' => 'print(1)'])
            ->assertServiceUnavailable()
            ->assertJsonPath('execution_status', 'runner_unavailable')
            ->assertJsonPath('error_code', 'runner_connection_failure');

        $this->assertDatabaseHas('submissions', ['challenge_id' => $challenge->id, 'execution_status' => 'runner_unavailable']);
    }

    public function test_judge_statuses_are_mapped_to_safe_execution_results(): void
    {
        $challenge = $this->seedFirstChallenge();
        $user = User::factory()->create();
        $statusId = 5;
        Http::preventStrayRequests();
        Http::fake(function (Request $request) use (&$statusId) {
            if (str_contains($request->url(), '/languages/')) {
                return Http::response(['id' => 71]);
            }
            if (str_contains($request->url(), '/submissions?')) {
                return Http::response(['token' => 'judge-token'], 201);
            }

            return Http::response(['status' => ['id' => $statusId, 'description' => 'Execution stopped'], 'stderr' => 'private detail']);
        });

        foreach ([5 => 'time_limit', 6 => 'compile_error', 9 => 'runtime_error'] as $judgeStatus => $expectedStatus) {
            $statusId = $judgeStatus;
            $this->actingAs($user)->postJson("/api/challenges/{$challenge->id}/run", ['source_code' => 'print(1)'])
                ->assertOk()
                ->assertJsonPath('execution_status', $expectedStatus)
                ->assertJsonPath('challenge_completed', false);
        }
    }

    public function test_memory_limit_and_maximum_output_size_are_enforced(): void
    {
        $challenge = $this->seedFirstChallenge();
        $user = User::factory()->create();
        $statusId = 11;
        $stdout = '';
        Http::preventStrayRequests();
        Http::fake(function (Request $request) use (&$statusId, &$stdout) {
            if (str_contains($request->url(), '/languages/')) {
                return Http::response(['id' => 71]);
            }
            if (str_contains($request->url(), '/submissions?')) {
                return Http::response(['token' => 'judge-token'], 201);
            }

            return Http::response([
                'status' => ['id' => $statusId, 'description' => 'Runtime status'],
                'stdout' => $stdout,
                'memory' => 128000,
            ]);
        });

        $this->actingAs($user)->postJson("/api/challenges/{$challenge->id}/run", ['source_code' => 'print(1)'])
            ->assertOk()
            ->assertJsonPath('execution_status', 'memory_limit');

        config(['judge0.max_output_chars' => 8]);
        $statusId = 3;
        $stdout = "123456789\n";
        $this->postJson("/api/challenges/{$challenge->id}/run", ['source_code' => 'print(123456789)'])
            ->assertOk()
            ->assertJsonPath('execution_status', 'output_limit')
            ->assertJsonPath('output', null);
    }

    public function test_malformed_poll_result_is_a_provider_protocol_error(): void
    {
        $challenge = $this->seedFirstChallenge();
        Http::preventStrayRequests();
        Http::fake(function (Request $request) {
            if (str_contains($request->url(), '/languages/')) {
                return Http::response(['id' => 71]);
            }
            if (str_contains($request->url(), '/submissions?')) {
                return Http::response(['token' => 'judge-token'], 201);
            }

            return Http::response(['state' => 'not a Judge0 status']);
        });

        $this->actingAs(User::factory()->create())
            ->postJson("/api/challenges/{$challenge->id}/run", ['source_code' => 'print(75)'])
            ->assertStatus(502)
            ->assertJsonPath('error_code', 'runner_unexpected_response')
            ->assertJsonPath('execution_status', 'runner_protocol_error');
    }

    public function test_hidden_test_failure_is_generic_and_does_not_return_hidden_output(): void
    {
        config(['judge0.enabled' => true, 'judge0.verified' => true]);
        Http::preventStrayRequests();
        Http::fake(['https://ce.judge0.com/languages/71' => Http::response(['id' => 71])]);
        app(CourseSeeder::class)->run();
        app(PythonChallengeSeeder::class)->run();
        $challenge = Course::query()->where('slug', 'python-fundamentals')->firstOrFail()->lessons()->skip(1)->firstOrFail()->challenges()->firstOrFail();
        $pollCount = 0;
        Http::preventStrayRequests();
        Http::fake(function (Request $request) use (&$pollCount) {
            if (str_contains($request->url(), '/languages/')) {
                return Http::response(['id' => 71]);
            }
            if (str_contains($request->url(), '/submissions?')) {
                return Http::response(['token' => 'judge-token'], 201);
            }

            $pollCount++;

            return Http::response([
                'status' => ['id' => 3, 'description' => 'Accepted'],
                'stdout' => $pollCount === 1 ? "45\n" : "999\n",
            ]);
        });

        $user = User::factory()->create();
        $firstLesson = Course::query()->where('slug', 'python-fundamentals')->firstOrFail()->lessons()->orderBy('lessons.order_number')->firstOrFail();
        $this->actingAs($user)->postJson("/api/lessons/{$firstLesson->id}/complete")->assertOk();

        $this->actingAs($user)
            ->postJson("/api/challenges/{$challenge->id}/run", ['source_code' => 'print(45)'])
            ->assertOk()
            ->assertJsonPath('execution_status', 'wrong_answer')
            ->assertJsonPath('passed_tests', 1)
            ->assertJsonPath('output', '45')
            ->assertJsonPath('error_message', 'A hidden test did not pass.')
            ->assertDontSee('999')
            ->assertDontSee('12');
    }

    public function test_runner_health_endpoint_is_authenticated_and_hides_provider_details(): void
    {
        config(['judge0.enabled' => true]);
        $this->getJson('/api/runner/health')->assertUnauthorized();
        Http::preventStrayRequests();
        Http::fake(['https://ce.judge0.com/languages/71' => Http::response(['id' => 71])]);

        $this->actingAs(User::factory()->create())
            ->getJson('/api/runner/health')
            ->assertOk()
            ->assertJsonPath('healthy', true)
            ->assertJsonPath('status', 'healthy')
            ->assertDontSee('X-Auth-Token')
            ->assertDontSee('api_key');
    }

    public function test_runner_health_distinguishes_authentication_and_provider_failure(): void
    {
        config(['judge0.enabled' => true]);
        $status = 401;
        Http::preventStrayRequests();
        Http::fake(function () use (&$status) {
            return Http::response(['detail' => 'private upstream detail'], $status);
        });
        $this->actingAs(User::factory()->create())
            ->getJson('/api/runner/health')
            ->assertServiceUnavailable()
            ->assertJsonPath('status', 'authentication_failure')
            ->assertDontSee('private upstream detail');

        $status = 502;
        $this->getJson('/api/runner/health')
            ->assertServiceUnavailable()
            ->assertJsonPath('status', 'provider_error')
            ->assertDontSee('private upstream detail');
    }

    public function test_runner_health_distinguishes_timeout_and_connection_failure(): void
    {
        config(['judge0.enabled' => true]);
        $message = 'cURL error 28: Operation timed out';
        Http::preventStrayRequests();
        Http::fake(function () use (&$message) {
            throw new ConnectionException($message);
        });
        $this->actingAs(User::factory()->create())
            ->getJson('/api/runner/health')
            ->assertStatus(503)
            ->assertJsonPath('status', 'timeout');

        $message = 'Could not resolve host';
        $this->getJson('/api/runner/health')
            ->assertStatus(503)
            ->assertJsonPath('status', 'connection_failure');
    }

    public function test_runner_health_rejects_unexpected_language_response_shapes(): void
    {
        config(['judge0.enabled' => true]);
        Http::preventStrayRequests();
        Http::fake(['https://ce.judge0.com/languages/71' => Http::response(['language' => 'Python'])]);

        $this->actingAs(User::factory()->create())
            ->getJson('/api/runner/health')
            ->assertServiceUnavailable()
            ->assertJsonPath('status', 'unexpected_response')
            ->assertJsonPath('error_code', 'runner_unexpected_response')
            ->assertDontSee('language');
    }

    public function test_submission_token_and_provider_errors_are_application_level_errors(): void
    {
        $challenge = $this->seedFirstChallenge();
        $user = User::factory()->create();
        $mode = 'missing_token';
        $providerStatus = 502;
        Http::preventStrayRequests();
        Http::fake(function (Request $request) use (&$mode, &$providerStatus) {
            if (str_contains($request->url(), '/languages/')) {
                return Http::response(['id' => 71]);
            }

            return $mode === 'missing_token'
                ? Http::response(['message' => 'private provider details'], 201)
                : Http::response(['detail' => 'private provider details'], $providerStatus);
        });

        $this->actingAs($user)->postJson("/api/challenges/{$challenge->id}/run", ['source_code' => 'print(75)'])
            ->assertStatus(502)
            ->assertJsonPath('error_code', 'runner_token_missing')
            ->assertDontSee('private provider details');

        $mode = 'provider_error';
        foreach ([502, 503] as $providerStatus) {
            $this->postJson("/api/challenges/{$challenge->id}/run", ['source_code' => 'print(75)'])
                ->assertServiceUnavailable()
                ->assertJsonPath('error_code', 'runner_provider_error')
                ->assertJsonPath('retryable', true)
                ->assertDontSee('private provider details');
        }
    }

    public function test_submission_connection_timeout_is_not_a_python_runtime_error(): void
    {
        $challenge = $this->seedFirstChallenge();
        Http::preventStrayRequests();
        Http::fake(function (Request $request) {
            if (str_contains($request->url(), '/languages/')) {
                return Http::response(['id' => 71]);
            }

            throw new ConnectionException('Operation timed out while connecting to provider');
        });

        $this->actingAs(User::factory()->create())
            ->postJson("/api/challenges/{$challenge->id}/run", ['source_code' => 'print(75)'])
            ->assertStatus(504)
            ->assertJsonPath('execution_status', 'runner_timeout')
            ->assertJsonPath('error_code', 'runner_timeout');
    }

    public function test_poll_timeout_is_not_reported_as_a_python_runtime_error(): void
    {
        config(['judge0.poll_attempts' => 1, 'judge0.poll_interval_microseconds' => 0]);
        $challenge = $this->seedFirstChallenge();
        Http::preventStrayRequests();
        Http::fake(function (Request $request) {
            if (str_contains($request->url(), '/languages/')) {
                return Http::response(['id' => 71]);
            }
            if (str_contains($request->url(), '/submissions?')) {
                return Http::response(['token' => 'judge-token'], 201);
            }

            return Http::response(['status' => ['id' => 2, 'description' => 'Processing']]);
        });

        $this->actingAs(User::factory()->create())
            ->postJson("/api/challenges/{$challenge->id}/run", ['source_code' => 'print(1)'])
            ->assertStatus(504)
            ->assertJsonPath('execution_status', 'runner_timeout')
            ->assertJsonPath('error_code', 'runner_poll_timeout');
    }

    private function seedFirstChallenge(): Challenge
    {
        config(['judge0.enabled' => true, 'judge0.verified' => true]);
        Http::preventStrayRequests();
        Http::fake(['https://ce.judge0.com/languages/71' => Http::response(['id' => 71])]);
        app(CourseSeeder::class)->run();
        app(PythonChallengeSeeder::class)->run();

        return Course::query()->where('slug', 'python-fundamentals')->firstOrFail()->lessons()->firstOrFail()->challenges()->firstOrFail();
    }
}
