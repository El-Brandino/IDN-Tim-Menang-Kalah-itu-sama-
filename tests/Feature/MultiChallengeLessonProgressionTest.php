<?php

namespace Tests\Feature;

use App\Models\Challenge;
use App\Models\ChallengeTestCase;
use App\Models\Chapter;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\User;
use App\Services\CompleteChallengeService;
use App\Services\RecalculateCourseProgressService;
use Illuminate\Foundation\Testing\LazilyRefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class MultiChallengeLessonProgressionTest extends TestCase
{
    use LazilyRefreshDatabase;

    public function test_single_challenge_saves_progress_and_grants_no_xp(): void
    {
        $user = User::factory()->create();
        [$course, $lessons] = $this->createCourseWithLessons(2);
        $lesson = $lessons[0];
        $nextLesson = $lessons[1];
        $challenge = $this->publishedChallenge($lesson, 'Single quest', 40);

        $this->actingAs($user);

        $this->getJson("/api/lessons/{$lesson->id}")
            ->assertOk()
            ->assertJsonPath('data.completed', false)
            ->assertJsonPath('data.challenge.id', $challenge->id)
            ->assertJsonPath('data.challenge.title', 'Single quest')
            ->assertJsonCount(1, 'data.challenges')
            ->assertJsonPath('data.challenges.0.id', $challenge->id)
            ->assertJsonPath('data.challenges.0.completed', false);

        $outcome = app(CompleteChallengeService::class)->completeWithOutcome($user, $challenge, 100);

        $this->assertSame(0, $outcome['xp_earned']);
        $this->assertSame(0, $user->fresh()->xp);
        $this->assertDatabaseMissing('user_lesson_progress', [
            'user_id' => $user->id,
            'lesson_id' => $lesson->id,
            'status' => 'completed',
        ]);
        $this->assertDatabaseHas('user_course_progress', [
            'user_id' => $user->id,
            'course_id' => $course->id,
            'progress_percentage' => 33,
        ]);

        $this->getJson("/api/lessons/{$lesson->id}")
            ->assertOk()
            ->assertJsonPath('data.completed', false)
            ->assertJsonPath('data.challenges.0.completed', true);
        $this->getJson("/api/lessons/{$nextLesson->id}")
            ->assertForbidden()
            ->assertJsonPath('error_code', 'lesson_locked');

        $this->completeLesson($lesson->id)
            ->assertOk()
            ->assertJsonPath('xp_earned', 10);
        $this->assertSame(10, $user->fresh()->xp);
        $this->getJson("/api/lessons/{$nextLesson->id}")->assertOk()->assertJsonPath('data.locked', false);
    }

    public function test_multiple_challenges_save_progress_and_only_the_lesson_unlocks_the_next_step(): void
    {
        $user = User::factory()->create();
        [$course, $lessons] = $this->createCourseWithLessons(2);
        $lesson = $lessons[0];
        $nextLesson = $lessons[1];
        $first = $this->publishedChallenge($lesson, 'First quest', 40);
        $second = $this->publishedChallenge($lesson, 'Second quest', 60);
        $this->publishedChallenge($lesson, 'Hidden quest', 999, false);

        $this->actingAs($user);

        $this->getJson("/api/lessons/{$lesson->id}")
            ->assertOk()
            ->assertJsonPath('data.challenge.id', $first->id)
            ->assertJsonCount(2, 'data.challenges')
            ->assertJsonPath('data.challenges.0.id', $first->id)
            ->assertJsonPath('data.challenges.1.id', $second->id)
            ->assertJsonPath('data.challenges.1.completed', false);

        $this->getJson("/api/courses/{$course->id}/chapters")
            ->assertOk()
            ->assertJsonCount(2, 'data.0.lessons.0.challenges')
            ->assertJsonPath('data.0.lessons.0.challenges.0.id', $first->id)
            ->assertJsonPath('data.0.lessons.0.challenges.1.id', $second->id);

        $service = app(CompleteChallengeService::class);
        $outcome = $service->completeWithOutcome($user, $second, 100);

        $this->assertSame(0, $outcome['xp_earned']);
        $this->assertSame(0, $user->fresh()->xp);
        $this->assertDatabaseMissing('user_lesson_progress', [
            'user_id' => $user->id,
            'lesson_id' => $lesson->id,
            'status' => 'completed',
        ]);
        $this->assertDatabaseHas('user_course_progress', [
            'user_id' => $user->id,
            'course_id' => $course->id,
            'progress_percentage' => 25,
        ]);

        $this->getJson("/api/lessons/{$nextLesson->id}")
            ->assertForbidden()
            ->assertJsonPath('error_code', 'lesson_locked');
        $this->getJson("/api/lessons/{$lesson->id}")
            ->assertOk()
            ->assertJsonPath('data.completed', false)
            ->assertJsonPath('data.challenges.0.completed', false)
            ->assertJsonPath('data.challenges.1.completed', true);
        $this->getJson('/api/dashboard')
            ->assertOk()
            ->assertJsonPath('continue_learning.lesson_id', $lesson->id)
            ->assertJsonPath('continue_learning.challenge_id', null)
            ->assertJsonPath('continue_learning.progress_percentage', 25);

        $outcome = $service->completeWithOutcome($user, $first, 100);

        $this->assertSame(0, $outcome['xp_earned']);
        $this->assertSame(0, $user->fresh()->xp);
        $this->assertDatabaseMissing('user_lesson_progress', [
            'user_id' => $user->id,
            'lesson_id' => $lesson->id,
            'status' => 'completed',
        ]);
        $this->assertDatabaseHas('user_course_progress', [
            'user_id' => $user->id,
            'course_id' => $course->id,
            'progress_percentage' => 50,
        ]);

        $this->completeLesson($lesson->id)
            ->assertOk()
            ->assertJsonPath('xp_earned', 10)
            ->assertJsonPath('lesson.completed', true)
            ->assertJsonCount(2, 'lesson.challenges')
            ->assertJsonPath('lesson.challenges.0.completed', true)
            ->assertJsonPath('lesson.challenges.1.completed', true);
        $this->assertSame(10, $user->fresh()->xp);
        $this->getJson("/api/lessons/{$nextLesson->id}")->assertOk()->assertJsonPath('data.locked', false);
        $this->getJson('/api/dashboard')
            ->assertOk()
            ->assertJsonPath('continue_learning.lesson_id', $nextLesson->id)
            ->assertJsonPath('continue_learning.challenge_id', null)
            ->assertJsonPath('continue_learning.progress_percentage', 75);

        $this->completeLesson($nextLesson->id)
            ->assertOk()
            ->assertJsonPath('xp_earned', 10);
        $this->assertSame(20, $user->fresh()->xp);
        $this->assertDatabaseHas('user_course_progress', [
            'user_id' => $user->id,
            'course_id' => $course->id,
            'progress_percentage' => 100,
            'status' => 'completed',
        ]);
        $this->getJson('/api/dashboard')
            ->assertOk()
            ->assertJsonPath('continue_learning', null)
            ->assertJsonPath('courses_completed', 1);
    }

    public function test_multiple_challenges_on_a_locked_lesson_cannot_be_bypassed_early(): void
    {
        $user = User::factory()->create();
        [, $lessons] = $this->createCourseWithLessons(2);
        $firstLesson = $lessons[0];
        $lockedLesson = $lessons[1];
        $firstChallenge = $this->publishedChallenge($firstLesson, 'First quest', 40);
        $secondChallenge = $this->publishedChallenge($firstLesson, 'Second quest', 60);
        $lockedChallenge = $this->publishedChallenge($lockedLesson, 'Locked quest', 70);

        $this->actingAs($user);

        $this->getJson("/api/lessons/{$lockedLesson->id}")
            ->assertForbidden()
            ->assertJsonPath('error_code', 'lesson_locked');
        $this->postJson("/api/lessons/{$lockedLesson->id}/complete")
            ->assertForbidden()
            ->assertJsonPath('error_code', 'lesson_locked');
        $this->getJson("/api/challenges/{$lockedChallenge->id}")
            ->assertForbidden()
            ->assertJsonPath('error_code', 'challenge_locked');
        $this->postJson("/api/challenges/{$lockedChallenge->id}/run", ['source_code' => 'print(1)'])
            ->assertForbidden()
            ->assertJsonPath('error_code', 'challenge_locked');

        app(CompleteChallengeService::class)->complete($user, $firstChallenge, 100);

        $this->getJson("/api/lessons/{$lockedLesson->id}")
            ->assertForbidden()
            ->assertJsonPath('error_code', 'lesson_locked');
        $this->getJson("/api/challenges/{$lockedChallenge->id}")
            ->assertForbidden()
            ->assertJsonPath('error_code', 'challenge_locked');

        app(CompleteChallengeService::class)->complete($user, $secondChallenge, 100);

        $this->getJson("/api/lessons/{$lockedLesson->id}")
            ->assertForbidden()
            ->assertJsonPath('error_code', 'lesson_locked');

        $this->completeLesson($firstLesson->id)->assertOk();

        $this->getJson("/api/lessons/{$lockedLesson->id}")
            ->assertOk()
            ->assertJsonPath('data.locked', false);
    }

    public function test_duplicate_accepted_submissions_save_attempts_once_and_only_the_lesson_unlocks_the_next_step(): void
    {
        config(['judge0.enabled' => true, 'judge0.verified' => true]);
        Http::preventStrayRequests();
        Http::fake(function (Request $request) {
            if (str_contains($request->url(), '/languages/')) {
                return Http::response(['id' => 71]);
            }
            if (str_contains($request->url(), '/submissions?')) {
                return Http::response(['token' => 'judge-token'], 201);
            }

            return Http::response([
                'status' => ['id' => 3, 'description' => 'Accepted'],
                'stdout' => "42\n",
                'time' => '0.01',
            ]);
        });

        $user = User::factory()->create();
        [, $lessons] = $this->createCourseWithLessons(2);
        $lesson = $lessons[0];
        $nextLesson = $lessons[1];
        $first = $this->publishedChallenge($lesson, 'First quest', 40);
        $second = $this->publishedChallenge($lesson, 'Second quest', 50);
        $this->addTestCase($first);
        $this->addTestCase($second);

        $this->actingAs($user);

        $this->postJson("/api/challenges/{$first->id}/run", ['source_code' => 'print(42)'])
            ->assertOk()
            ->assertJsonPath('execution_status', 'accepted')
            ->assertJsonPath('challenge_completed', true)
            ->assertJsonPath('xp_earned', 0)
            ->assertJsonPath('attempts', 1)
            ->assertJsonPath('course_progress', 25)
            ->assertJsonPath('next_lesson', null);
        $this->assertDatabaseMissing('user_lesson_progress', [
            'user_id' => $user->id,
            'lesson_id' => $lesson->id,
            'status' => 'completed',
        ]);

        $this->postJson("/api/challenges/{$first->id}/run", ['source_code' => 'print(42)'])
            ->assertOk()
            ->assertJsonPath('execution_status', 'accepted')
            ->assertJsonPath('challenge_completed', true)
            ->assertJsonPath('xp_earned', 0)
            ->assertJsonPath('attempts', 2)
            ->assertJsonPath('course_progress', 25)
            ->assertJsonPath('next_lesson', null);
        $this->assertSame(0, $user->fresh()->xp);
        $this->assertDatabaseMissing('user_lesson_progress', [
            'user_id' => $user->id,
            'lesson_id' => $lesson->id,
            'status' => 'completed',
        ]);
        $this->assertDatabaseHas('user_challenge_progress', [
            'user_id' => $user->id,
            'challenge_id' => $first->id,
            'status' => 'completed',
            'attempts' => 2,
        ]);

        $this->postJson("/api/challenges/{$second->id}/run", ['source_code' => 'print(42)'])
            ->assertOk()
            ->assertJsonPath('execution_status', 'accepted')
            ->assertJsonPath('challenge_completed', true)
            ->assertJsonPath('xp_earned', 0)
            ->assertJsonPath('attempts', 1)
            ->assertJsonPath('course_progress', 50)
            ->assertJsonPath('next_lesson', null);
        $this->assertSame(0, $user->fresh()->xp);
        $this->assertDatabaseMissing('user_lesson_progress', [
            'user_id' => $user->id,
            'lesson_id' => $lesson->id,
            'status' => 'completed',
        ]);

        $this->postJson("/api/challenges/{$second->id}/run", ['source_code' => 'print(42)'])
            ->assertOk()
            ->assertJsonPath('challenge_completed', true)
            ->assertJsonPath('xp_earned', 0)
            ->assertJsonPath('attempts', 2)
            ->assertJsonPath('course_progress', 50);
        $this->assertDatabaseCount('user_challenge_progress', 2);
        $this->assertDatabaseCount('submissions', 4);
        $this->assertSame(0, $user->lessonProgress()->where('status', 'completed')->count());
        $this->assertDatabaseHas('user_course_progress', [
            'user_id' => $user->id,
            'progress_percentage' => 50,
        ]);

        $this->completeLesson($lesson->id)
            ->assertOk()
            ->assertJsonPath('xp_earned', 10);
        $this->assertSame(10, $user->fresh()->xp);
        $this->assertSame(1, $user->lessonProgress()->where('status', 'completed')->count());
        $this->getJson("/api/lessons/{$nextLesson->id}")->assertOk()->assertJsonPath('data.locked', false);
        $this->assertDatabaseHas('user_course_progress', [
            'user_id' => $user->id,
            'progress_percentage' => 75,
        ]);
    }

    public function test_lesson_without_published_challenges_awards_lesson_xp_once_and_unpublished_challenge_is_not_playable(): void
    {
        $user = User::factory()->create();
        [, $lessons] = $this->createCourseWithLessons(2);
        $lesson = $lessons[0];
        $unpublished = $this->publishedChallenge($lesson, 'Unpublished quest', 999, false);

        $this->actingAs($user);

        $this->getJson("/api/lessons/{$lesson->id}")
            ->assertOk()
            ->assertJsonPath('data.challenge', null)
            ->assertJsonCount(0, 'data.challenges');
        $this->getJson("/api/challenges/{$unpublished->id}")
            ->assertNotFound()
            ->assertJsonPath('error_code', 'not_found');
        $this->postJson("/api/challenges/{$unpublished->id}/run", ['source_code' => 'print(1)'])
            ->assertNotFound()
            ->assertJsonPath('error_code', 'not_found');

        $this->completeLesson($lesson->id)
            ->assertOk()
            ->assertJsonPath('xp_earned', 10);
        $this->completeLesson($lesson->id)
            ->assertOk()
            ->assertJsonPath('xp_earned', 0);
        $this->assertSame(10, $user->fresh()->xp);
        $this->assertDatabaseHas('user_course_progress', [
            'user_id' => $user->id,
            'progress_percentage' => 50,
            'status' => 'in_progress',
        ]);
    }

    public function test_course_progress_recalculation_counts_each_published_challenge_and_is_idempotent(): void
    {
        $user = User::factory()->create();
        [$course, $lessons] = $this->createCourseWithLessons(1);
        $lesson = $lessons[0];
        $first = $this->publishedChallenge($lesson, 'First quest', 40);
        $second = $this->publishedChallenge($lesson, 'Second quest', 60);

        $completion = app(CompleteChallengeService::class);
        $progress = app(RecalculateCourseProgressService::class);

        $progress->recalculate($user, $course);
        $this->assertDatabaseHas('user_course_progress', [
            'user_id' => $user->id,
            'course_id' => $course->id,
            'progress_percentage' => 0,
            'status' => 'in_progress',
        ]);

        $completion->complete($user, $first, 100);
        $this->assertDatabaseHas('user_course_progress', [
            'user_id' => $user->id,
            'course_id' => $course->id,
            'progress_percentage' => 33,
            'status' => 'in_progress',
        ]);
        $this->assertDatabaseMissing('user_lesson_progress', [
            'user_id' => $user->id,
            'lesson_id' => $lesson->id,
            'status' => 'completed',
        ]);

        $progress->recalculateForCourse($course);
        $this->assertDatabaseHas('user_course_progress', [
            'user_id' => $user->id,
            'course_id' => $course->id,
            'progress_percentage' => 33,
            'status' => 'in_progress',
        ]);

        $completion->complete($user, $second, 100);
        $courseProgress = $user->courseProgress()->where('course_id', $course->id)->firstOrFail();
        $this->assertSame(66, $courseProgress->progress_percentage);
        $this->assertSame('in_progress', $courseProgress->status);
        $this->assertNull($courseProgress->completed_at);

        $this->actingAs($user);
        $this->completeLesson($lesson->id)
            ->assertOk()
            ->assertJsonPath('xp_earned', 10);
        $courseProgress->refresh();
        $this->assertSame(100, $courseProgress->progress_percentage);
        $this->assertSame('completed', $courseProgress->status);
        $this->assertNotNull($courseProgress->completed_at);

        $completedAt = $courseProgress->completed_at?->toDateTimeString();
        $progress->recalculateForCourse($course);
        $progress->recalculate($user, $course);
        $courseProgress->refresh();
        $this->assertSame(100, $courseProgress->progress_percentage);
        $this->assertSame('completed', $courseProgress->status);
        $this->assertSame($completedAt, $courseProgress->completed_at?->toDateTimeString());
        $this->assertSame(10, $user->fresh()->xp);
    }

    /** @return array{0: Course, 1: Collection<int, Lesson>} */
    private function createCourseWithLessons(int $lessonCount): array
    {
        $course = Course::factory()->create(['is_published' => true]);
        $chapter = Chapter::factory()->create([
            'course_id' => $course->id,
            'order_number' => 1,
            'is_published' => true,
        ]);
        $lessons = collect();

        for ($order = 1; $order <= $lessonCount; $order++) {
            $lessons->push(Lesson::factory()->create([
                'chapter_id' => $chapter->id,
                'order_number' => $order,
                'is_published' => true,
            ]));
        }

        return [$course, $lessons];
    }

    private function publishedChallenge(Lesson $lesson, string $title, int $xpReward, bool $isPublished = true): Challenge
    {
        return Challenge::factory()->create([
            'lesson_id' => $lesson->id,
            'title' => $title,
            'xp_reward' => $xpReward,
            'is_published' => $isPublished,
        ]);
    }

    private function addTestCase(Challenge $challenge): ChallengeTestCase
    {
        return ChallengeTestCase::factory()->create([
            'challenge_id' => $challenge->id,
            'input_data' => null,
            'expected_output' => '42',
            'is_hidden' => false,
            'order_number' => 1,
        ]);
    }
}
