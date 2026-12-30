<?php

namespace Tests\Feature;

use App\Models\Challenge;
use App\Models\Chapter;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\User;
use App\Models\UserChallengeProgress;
use App\Models\UserCourseProgress;
use App\Models\UserLessonProgress;
use App\Services\LearningPathService;
use Database\Seeders\CourseSeeder;
use Illuminate\Foundation\Testing\LazilyRefreshDatabase;
use Tests\TestCase;

class ArchivedCourseVisibilityTest extends TestCase
{
    use LazilyRefreshDatabase;

    public function test_archived_courses_are_hidden_from_the_catalog_and_course_endpoints_return_404(): void
    {
        app(CourseSeeder::class)->run();
        $archived = $this->createArchivedCourseWithPublishedContent()['course'];

        $this->getJson('/api/courses')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'python')
            ->assertDontSee('archived-javascript');

        $this->getJson("/api/courses/{$archived->id}")
            ->assertNotFound()
            ->assertJsonPath('error_code', 'not_found')
            ->assertJsonPath('message', 'Course not found.');

        $this->getJson("/api/courses/{$archived->id}/chapters")
            ->assertNotFound()
            ->assertJsonPath('error_code', 'not_found')
            ->assertJsonPath('message', 'Course not found.');
    }

    public function test_archived_course_lessons_and_challenges_return_404_even_when_their_content_is_published(): void
    {
        ['lesson' => $lesson, 'challenge' => $challenge] = $this->createArchivedCourseWithPublishedContent();
        $user = User::factory()->create();

        $this->actingAs($user);
        $this->getJson("/api/lessons/{$lesson->id}")
            ->assertNotFound()
            ->assertJsonPath('error_code', 'not_found');
        $this->postJson("/api/lessons/{$lesson->id}/complete")
            ->assertNotFound()
            ->assertJsonPath('error_code', 'not_found');
        $this->postJson("/api/lessons/{$lesson->id}/run", ['source_code' => 'console.log(1)'])
            ->assertNotFound()
            ->assertJsonPath('error_code', 'not_found');
        $this->getJson("/api/challenges/{$challenge->id}")
            ->assertNotFound()
            ->assertJsonPath('error_code', 'not_found');
        $this->postJson("/api/challenges/{$challenge->id}/run", ['source_code' => 'console.log(1)'])
            ->assertNotFound()
            ->assertJsonPath('error_code', 'not_found');

        $this->assertDatabaseCount('submissions', 0);
        $this->assertDatabaseCount('user_lesson_progress', 0);
        $this->assertDatabaseCount('user_challenge_progress', 0);
        $this->assertDatabaseCount('user_course_progress', 0);
    }

    public function test_archived_course_progress_is_excluded_from_dashboard_profile_and_progress_endpoints(): void
    {
        app(CourseSeeder::class)->run();
        $python = Course::query()->where('slug', 'python')->firstOrFail();
        $activeLesson = app(LearningPathService::class)->orderedLessons($python)->firstOrFail();
        $user = User::factory()->create();

        UserCourseProgress::factory()->create([
            'user_id' => $user->id,
            'course_id' => $python->id,
            'status' => 'in_progress',
            'progress_percentage' => 3,
        ]);
        UserLessonProgress::factory()->create([
            'user_id' => $user->id,
            'lesson_id' => $activeLesson->id,
            'status' => 'completed',
            'completed_at' => now(),
        ]);

        ['course' => $archived, 'lesson' => $archivedLesson, 'challenge' => $archivedChallenge] = $this->createArchivedCourseWithPublishedContent();
        UserCourseProgress::factory()->create([
            'user_id' => $user->id,
            'course_id' => $archived->id,
            'status' => 'completed',
            'progress_percentage' => 100,
            'completed_at' => now(),
        ]);
        UserLessonProgress::factory()->create([
            'user_id' => $user->id,
            'lesson_id' => $archivedLesson->id,
            'status' => 'completed',
            'completed_at' => now(),
        ]);
        UserChallengeProgress::factory()->create([
            'user_id' => $user->id,
            'challenge_id' => $archivedChallenge->id,
            'status' => 'completed',
            'completed_at' => now(),
        ]);

        $this->actingAs($user->refresh());

        $this->getJson('/api/progress')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.course.id', $python->id)
            ->assertDontSee('Archived JavaScript');

        $this->getJson('/api/dashboard')
            ->assertOk()
            ->assertJsonPath('courses_started', 1)
            ->assertJsonPath('courses_completed', 0)
            ->assertJsonPath('completed_challenges', 0)
            ->assertJsonPath('continue_learning.course_id', $python->id)
            ->assertJsonCount(1, 'courses')
            ->assertJsonCount(1, 'recent_activity')
            ->assertJsonPath('recent_activity.0.type', 'lesson')
            ->assertJsonPath('recent_activity.0.title', $activeLesson->title)
            ->assertJsonPath('recent_activity.0.course', 'Python')
            ->assertDontSee('Archived JavaScript')
            ->assertDontSee($archivedLesson->title)
            ->assertDontSee($archivedChallenge->title);

        $this->getJson('/api/profile')
            ->assertOk()
            ->assertJsonPath('stats.lessons_completed', 1)
            ->assertJsonPath('stats.challenges_completed', 0)
            ->assertJsonPath('stats.courses_completed', 0);
    }

    public function test_archived_and_unpublished_courses_have_no_ordered_lessons_or_continue_target(): void
    {
        $user = User::factory()->create();
        ['course' => $archived, 'lesson' => $archivedLesson] = $this->createArchivedCourseWithPublishedContent();
        $archivedProgress = UserCourseProgress::factory()->create([
            'user_id' => $user->id,
            'course_id' => $archived->id,
            'last_lesson_id' => $archivedLesson->id,
        ]);

        $unpublished = Course::factory()->create([
            'slug' => 'unpublished-python',
            'language' => 'python',
            'is_published' => false,
            'archived_at' => null,
        ]);
        $unpublishedChapter = Chapter::factory()->create(['course_id' => $unpublished->id, 'is_published' => true]);
        $unpublishedLesson = Lesson::factory()->create(['chapter_id' => $unpublishedChapter->id, 'is_published' => true]);
        $unpublishedProgress = UserCourseProgress::factory()->create([
            'user_id' => $user->id,
            'course_id' => $unpublished->id,
            'last_lesson_id' => $unpublishedLesson->id,
        ]);

        $learningPath = app(LearningPathService::class);

        $this->assertCount(0, $learningPath->orderedLessons($archived));
        $this->assertNull($learningPath->continueTarget($archivedProgress, $user));
        $this->assertCount(0, $learningPath->orderedLessons($unpublished));
        $this->assertNull($learningPath->continueTarget($unpublishedProgress, $user));
    }

    /** @return array{course: Course, chapter: Chapter, lesson: Lesson, challenge: Challenge} */
    private function createArchivedCourseWithPublishedContent(): array
    {
        $course = Course::factory()->create([
            'slug' => 'archived-javascript',
            'title' => 'Archived JavaScript',
            'language' => 'javascript',
            'is_published' => true,
            'archived_at' => now(),
        ]);
        $chapter = Chapter::factory()->create(['course_id' => $course->id, 'is_published' => true]);
        $lesson = Lesson::factory()->create(['chapter_id' => $chapter->id, 'order_number' => 1, 'is_published' => true]);
        $challenge = Challenge::factory()->create(['lesson_id' => $lesson->id, 'language' => 'javascript', 'is_published' => true]);

        return compact('course', 'chapter', 'lesson', 'challenge');
    }
}
