<?php

namespace Tests\Feature;

use App\Models\Challenge;
use App\Models\Course;
use App\Models\Submission;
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

        $challenge = Challenge::query()->where('title', 'Send the first signal')->firstOrFail();
        $this->assertFalse($challenge->is_published);
        $this->actingAs(User::factory()->create())
            ->getJson("/api/challenges/{$challenge->id}")
            ->assertNotFound()
            ->assertJsonPath('error_code', 'not_found')
            ->assertJsonPath('message', 'Quest not found.');
    }

    public function test_unverified_runner_returns_service_unavailable_for_published_challenges(): void
    {
        config(['judge0.enabled' => true, 'judge0.verified' => false]);
        app(CourseSeeder::class)->run();
        app(PythonChallengeSeeder::class)->run();

        $challenge = Challenge::query()->where('title', 'Send the first signal')->firstOrFail();
        $challenge->update(['is_published' => true]);

        $this->actingAs(User::factory()->create())
            ->getJson("/api/challenges/{$challenge->id}")
            ->assertServiceUnavailable()
            ->assertJsonPath('error_code', 'runner_unverified')
            ->assertJsonPath('retryable', false);
    }

    public function test_challenges_stay_unpublished_when_the_verified_runner_is_unhealthy(): void
    {
        config(['judge0.enabled' => true, 'judge0.verified' => true]);
        Http::preventStrayRequests();
        Http::fake(['https://ce.judge0.com/languages/71' => Http::response(['detail' => 'origin error'], 502)]);
        app(CourseSeeder::class)->run();
        app(PythonChallengeSeeder::class)->run();

        $challenge = Challenge::query()->where('title', 'Send the first signal')->firstOrFail();
        $this->assertFalse($challenge->is_published);
    }

    public function test_challenge_data_requires_authentication_and_does_not_expose_test_cases(): void
    {
        $challenge = $this->seedFirstChallenge();
        $this->getJson("/api/challenges/{$challenge->id}")->assertUnauthorized();

        $this->actingAs(User::factory()->create())
            ->getJson("/api/challenges/{$challenge->id}")
            ->assertOk()
            ->assertJsonPath('data.title', 'Send the first signal')
            ->assertJsonPath('data.progress.completed', false)
            ->assertDontSee('expected_output')
            ->assertDontSee('input_data');
    }

    public function test_run_validates_source_code_and_saves_successful_progress_once(): void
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

            return Http::response(['status' => ['id' => 3, 'description' => 'Accepted'], 'stdout' => "Python online\n", 'time' => '0.01']);
        });

        $this->actingAs($user)->postJson("/api/challenges/{$challenge->id}/run", ['source_code' => ''])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('source_code');

        $nextLesson = $challenge->lesson->chapter->lessons()->where('order_number', '>', $challenge->lesson->order_number)->orderBy('order_number')->firstOrFail();
        $response = $this->postJson("/api/challenges/{$challenge->id}/run", ['source_code' => "energy = 75\nprint(energy)"]);
        $response->assertOk()
            ->assertJsonPath('execution_status', 'accepted')
            ->assertJsonPath('passed_tests', 1)
            ->assertJsonPath('challenge_completed', true)
            ->assertJsonPath('xp_earned', 0)
            ->assertJsonPath('output', 'Python online')
            ->assertJsonPath('attempts', 1)
            ->assertJsonPath('best_score', 100)
            ->assertJsonPath('course_progress', 2)
            ->assertJsonPath('course.id', $challenge->lesson->chapter->course_id)
            ->assertJsonPath('course.title', 'Python')
            ->assertJsonPath('next_lesson', null);

        $this->postJson("/api/challenges/{$challenge->id}/run", ['source_code' => "energy = 75\nprint(energy)"])
            ->assertOk()
            ->assertJsonPath('xp_earned', 0)
            ->assertJsonPath('attempts', 2)
            ->assertJsonPath('best_score', 100);

        $this->assertSame(0, $user->fresh()->xp);
        $this->assertDatabaseHas('user_challenge_progress', [
            'user_id' => $user->id,
            'challenge_id' => $challenge->id,
            'status' => 'completed',
            'attempts' => 2,
            'best_score' => 100,
        ]);
        $this->assertDatabaseMissing('user_lesson_progress', [
            'user_id' => $user->id,
            'lesson_id' => $challenge->lesson_id,
            'status' => 'completed',
        ]);
        $this->assertDatabaseHas('submissions', [
            'user_id' => $user->id,
            'challenge_id' => $challenge->id,
            'execution_status' => 'accepted',
            'passed_tests' => 1,
            'total_tests' => 1,
            'execution_time' => 10,
        ]);

        $this->completeLesson($challenge->lesson_id)
            ->assertOk()
            ->assertJsonPath('xp_earned', 10);
        $this->assertSame(10, $user->fresh()->xp);
        $this->getJson("/api/lessons/{$nextLesson->id}")->assertOk()->assertJsonPath('data.locked', false);
        $this->assertDatabaseHas('user_lesson_progress', [
            'user_id' => $user->id,
            'lesson_id' => $challenge->lesson_id,
            'status' => 'completed',
        ]);
        $this->assertDatabaseHas('user_course_progress', [
            'user_id' => $user->id,
            'progress_percentage' => 5,
        ]);
        Http::assertSent(fn (Request $request): bool => str_contains($request->url(), '/submissions?')
            && $request->isJson()
            && $request->data()['source_code'] === "energy = 75\nprint(energy)"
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
        $this->fakeJudge0Probe();
        app(CourseSeeder::class)->run();
        app(PythonChallengeSeeder::class)->run();
        $firstChallenge = Course::query()->where('slug', 'python')->firstOrFail()->lessons()->firstOrFail()->challenges()->firstOrFail();
        $challenge = Challenge::query()->where('title', 'Greet the world')->firstOrFail();
        $phase = 'unlock';
        $pollCount = 0;
        Http::preventStrayRequests();
        Http::fake(function (Request $request) use (&$phase, &$pollCount) {
            if (str_contains($request->url(), '/languages/')) {
                return Http::response(['id' => 71]);
            }
            if (str_contains($request->url(), '/submissions?')) {
                return Http::response(['token' => 'judge-token'], 201);
            }

            if ($phase === 'unlock') {
                return Http::response(['status' => ['id' => 3, 'description' => 'Accepted'], 'stdout' => "Python online\n"]);
            }

            $pollCount++;

            return Http::response([
                'status' => ['id' => 3, 'description' => 'Accepted'],
                'stdout' => $pollCount === 1 ? "Hello, World!\n" : "999\n",
            ]);
        });

        $user = User::factory()->create();
        $this->actingAs($user)
            ->postJson("/api/challenges/{$firstChallenge->id}/run", ['source_code' => "print('Python online')"])
            ->assertOk()
            ->assertJsonPath('execution_status', 'accepted');

        $phase = 'hidden';
        $this->completeLesson($firstChallenge->lesson_id)->assertOk();
        $this->postJson("/api/challenges/{$challenge->id}/run", ['source_code' => "print('Hello, World!')"])
            ->assertOk()
            ->assertJsonPath('execution_status', 'wrong_answer')
            ->assertJsonPath('passed_tests', 1)
            ->assertJsonPath('output', 'Hello, World!')
            ->assertJsonPath('error_message', 'A hidden test did not pass.')
            ->assertDontSee('999');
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

    public function test_lesson_completes_without_its_quest_and_the_quest_still_saves_progress(): void
    {
        $challenge = $this->seedFirstChallenge();
        $lesson = $challenge->lesson;
        $nextLesson = $lesson->chapter->lessons()->where('order_number', '>', $lesson->order_number)->orderBy('order_number')->firstOrFail();
        $user = User::factory()->create();
        Http::preventStrayRequests();
        Http::fake(function (Request $request) {
            if (str_contains($request->url(), '/languages/')) {
                return Http::response(['id' => 71]);
            }
            if (str_contains($request->url(), '/submissions?')) {
                return Http::response(['token' => 'judge-token'], 201);
            }

            return Http::response(['status' => ['id' => 3, 'description' => 'Accepted'], 'stdout' => "Python online\n", 'time' => '0.01']);
        });
        $this->actingAs($user);

        $this->completeLesson($lesson->id)
            ->assertOk()
            ->assertJsonPath('xp_earned', 10);
        $this->getJson("/api/lessons/{$nextLesson->id}")->assertOk()->assertJsonPath('data.locked', false);
        $this->assertSame(10, $user->fresh()->xp);
        $this->assertDatabaseHas('user_lesson_progress', ['user_id' => $user->id, 'lesson_id' => $lesson->id, 'status' => 'completed']);

        $this->postJson("/api/challenges/{$challenge->id}/run", ['source_code' => "print('Python online')"])
            ->assertOk()
            ->assertJsonPath('execution_status', 'accepted')
            ->assertJsonPath('challenge_completed', true)
            ->assertJsonPath('xp_earned', 0)
            ->assertJsonPath('next_lesson.id', $nextLesson->id);

        $this->assertSame(10, $user->fresh()->xp);
        $this->assertDatabaseHas('user_lesson_progress', ['user_id' => $user->id, 'lesson_id' => $lesson->id, 'status' => 'completed']);
        $this->assertDatabaseHas('user_course_progress', ['user_id' => $user->id, 'progress_percentage' => 5]);
        $this->getJson("/api/lessons/{$nextLesson->id}")->assertOk()->assertJsonPath('data.locked', false);
        $this->completeLesson($lesson->id)
            ->assertOk()
            ->assertJsonPath('xp_earned', 0);
        $this->assertSame(10, $user->fresh()->xp);
    }

    public function test_runner_maps_challenge_language_to_the_configured_judge0_language_id(): void
    {
        $challenge = $this->seedFirstChallenge();
        $challenge->update(['language' => 'javascript']);
        config(['judge0.languages.javascript' => 63]);
        Http::preventStrayRequests();
        Http::fake(function (Request $request) {
            if (str_contains($request->url(), '/languages/')) {
                return Http::response(['id' => 71]);
            }
            if (str_contains($request->url(), '/submissions?')) {
                return Http::response(['token' => 'judge-token'], 201);
            }

            return Http::response(['status' => ['id' => 3, 'description' => 'Accepted'], 'stdout' => "Python online\n", 'time' => '0.01']);
        });

        $this->actingAs(User::factory()->create())
            ->postJson("/api/challenges/{$challenge->id}/run", ['source_code' => 'console.log(75)'])
            ->assertOk()
            ->assertJsonPath('execution_status', 'accepted');

        Http::assertSent(fn (Request $request): bool => str_contains($request->url(), '/submissions?')
            && $request->data()['language_id'] === 63);
    }

    public function test_unsupported_challenge_language_returns_a_protocol_error_without_submitting_to_the_provider(): void
    {
        $challenge = $this->seedFirstChallenge();
        $challenge->update(['language' => 'ruby']);
        Http::preventStrayRequests();
        Http::fake(['https://ce.judge0.com/languages/71' => Http::response(['id' => 71])]);

        $this->actingAs(User::factory()->create())
            ->postJson("/api/challenges/{$challenge->id}/run", ['source_code' => 'puts 75'])
            ->assertStatus(422)
            ->assertJsonPath('error_code', 'challenge_language_unsupported')
            ->assertJsonPath('execution_status', 'runner_protocol_error');

        Http::assertNotSent(fn (Request $request): bool => str_contains($request->url(), '/submissions'));
        $this->assertDatabaseHas('submissions', ['challenge_id' => $challenge->id, 'execution_status' => 'runner_protocol_error']);
    }

    public function test_polling_window_covers_total_execution_timeout_beyond_configured_poll_attempts(): void
    {
        config([
            'judge0.poll_attempts' => 1,
            'judge0.poll_interval_microseconds' => 10000,
            'judge0.total_execution_timeout' => 2,
        ]);
        $challenge = $this->seedFirstChallenge();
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

            return $pollCount < 2
                ? Http::response(['status' => ['id' => 2, 'description' => 'Processing']])
                : Http::response(['status' => ['id' => 3, 'description' => 'Accepted'], 'stdout' => "Python online\n", 'time' => '0.01']);
        });

        $this->actingAs(User::factory()->create())
            ->postJson("/api/challenges/{$challenge->id}/run", ['source_code' => "print('Python online')"])
            ->assertOk()
            ->assertJsonPath('execution_status', 'accepted')
            ->assertJsonPath('passed_tests', 1);

        $this->assertSame(2, $pollCount);
    }

    public function test_submission_history_is_authenticated_and_scoped_to_the_current_user(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $ownSubmission = Submission::factory()->create(['user_id' => $owner->id]);
        $otherSubmission = Submission::factory()->create(['user_id' => $other->id]);

        $this->getJson('/api/submissions')->assertUnauthorized();
        $this->getJson("/api/submissions/{$ownSubmission->id}")->assertUnauthorized();

        $this->actingAs($owner)->getJson('/api/submissions')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $ownSubmission->id)
            ->assertJsonPath('data.0.challenge_id', $ownSubmission->challenge_id);
        $this->actingAs($owner)->getJson("/api/submissions/{$ownSubmission->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $ownSubmission->id);
        $this->actingAs($owner)->getJson("/api/submissions/{$otherSubmission->id}")
            ->assertNotFound()
            ->assertJsonPath('error_code', 'not_found')
            ->assertJsonPath('message', 'Submission not found.');
    }

    private function seedFirstChallenge(): Challenge
    {
        config(['judge0.enabled' => true, 'judge0.verified' => true]);
        $this->fakeJudge0Probe();
        app(CourseSeeder::class)->run();
        app(PythonChallengeSeeder::class)->run();

        return Course::query()->where('slug', 'python')->firstOrFail()->lessons()->firstOrFail()->challenges()->firstOrFail();
    }
}
