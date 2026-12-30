<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Lesson;
use App\Models\User;
use App\Services\LearningPathService;
use App\Services\LessonCompletionAttestation;
use Database\Seeders\CourseSeeder;
use Illuminate\Foundation\Testing\LazilyRefreshDatabase;
use Tests\TestCase;

class LessonCompletionSecurityTest extends TestCase
{
    use LazilyRefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        app(CourseSeeder::class)->run();
    }

    public function test_completing_a_lesson_requires_the_token_issued_with_the_lesson_page(): void
    {
        $user = User::factory()->create();
        $lessonId = $this->lessonIds()[0];
        $this->actingAs($user);

        $this->postJson("/api/lessons/{$lessonId}/complete")
            ->assertForbidden()
            ->assertJsonPath('error_code', 'completion_token_invalid');

        $this->postJson("/api/lessons/{$lessonId}/complete", ['completion_token' => 'made-up-token'])
            ->assertForbidden()
            ->assertJsonPath('error_code', 'completion_token_invalid');

        $this->assertSame(0, $user->fresh()->xp);

        $this->completeLesson($lessonId)
            ->assertOk()
            ->assertJsonPath('xp_earned', 10);
    }

    public function test_a_completion_token_is_bound_to_its_user_and_lesson(): void
    {
        [$firstLessonId, $secondLessonId] = $this->lessonIds();
        $owner = User::factory()->create();
        $intruder = User::factory()->create();
        $attestation = app(LessonCompletionAttestation::class);

        $this->actingAs($owner);
        $ownerToken = $this->getJson("/api/lessons/{$firstLessonId}")
            ->assertOk()
            ->json('completion_token');

        $this->actingAs($intruder);
        $this->postJson("/api/lessons/{$firstLessonId}/complete", ['completion_token' => $ownerToken])
            ->assertForbidden()
            ->assertJsonPath('error_code', 'completion_token_invalid');

        $this->actingAs($owner);
        $foreignToken = $attestation->issue($owner, Lesson::query()->findOrFail($secondLessonId));
        $this->postJson("/api/lessons/{$firstLessonId}/complete", ['completion_token' => $foreignToken])
            ->assertForbidden()
            ->assertJsonPath('error_code', 'completion_token_invalid');

        $this->assertSame(0, $owner->fresh()->xp);
    }

    public function test_an_expired_completion_token_is_rejected(): void
    {
        config(['lesson_completion.attestation_ttl_seconds' => 60]);

        $user = User::factory()->create();
        $lessonId = $this->lessonIds()[0];
        $this->actingAs($user);

        $token = $this->getJson("/api/lessons/{$lessonId}")
            ->assertOk()
            ->json('completion_token');

        $this->travel(61)->seconds();

        $this->postJson("/api/lessons/{$lessonId}/complete", ['completion_token' => $token])
            ->assertForbidden()
            ->assertJsonPath('error_code', 'completion_token_invalid');

        $this->assertSame(0, $user->fresh()->xp);
    }

    public function test_completion_requests_are_rate_limited_per_user(): void
    {
        config(['lesson_completion.per_minute' => 2]);

        $user = User::factory()->create();
        $lessonId = $this->lessonIds()[0];
        $this->actingAs($user);

        $token = $this->getJson("/api/lessons/{$lessonId}")
            ->assertOk()
            ->json('completion_token');

        $this->postJson("/api/lessons/{$lessonId}/complete", ['completion_token' => $token])
            ->assertOk()
            ->assertJsonPath('xp_earned', 10);

        $this->postJson("/api/lessons/{$lessonId}/complete", ['completion_token' => $token])
            ->assertOk()
            ->assertJsonPath('xp_earned', 0);

        $this->postJson("/api/lessons/{$lessonId}/complete", ['completion_token' => $token])
            ->assertStatus(429)
            ->assertJsonPath('error_code', 'too_many_attempts');
    }

    public function test_completions_are_refused_once_a_server_runner_verifies_runs(): void
    {
        config(['lesson_completion.require_verified_run' => true]);

        $user = User::factory()->create();
        $lessonId = $this->lessonIds()[0];
        $this->actingAs($user);

        $token = $this->getJson("/api/lessons/{$lessonId}")
            ->assertOk()
            ->json('completion_token');

        $this->postJson("/api/lessons/{$lessonId}/complete", ['completion_token' => $token])
            ->assertForbidden()
            ->assertJsonPath('error_code', 'verified_run_required');

        $this->assertSame(0, $user->fresh()->xp);
    }

    /** @return array{0: int, 1: int} */
    private function lessonIds(): array
    {
        $course = Course::query()->where('slug', 'python')->firstOrFail();
        $lessons = app(LearningPathService::class)->orderedLessons($course);

        return [$lessons->first()->getKey(), $lessons->get(1)->getKey()];
    }
}
