<?php

namespace Tests\Feature;

use App\Models\Achievement;
use App\Models\Challenge;
use App\Models\Chapter;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\User;
use App\Services\CompleteChallengeService;
use App\Services\LearningPathService;
use Database\Seeders\AchievementSeeder;
use Database\Seeders\CourseSeeder;
use Database\Seeders\PythonChallengeSeeder;
use Illuminate\Foundation\Testing\LazilyRefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class PhaseFiveProductTest extends TestCase
{
    use LazilyRefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        app(CourseSeeder::class)->run();
        app(AchievementSeeder::class)->run();
    }

    public function test_lessons_unlock_in_order_and_completion_awards_xp_once(): void
    {
        $user = User::factory()->create();
        $lessons = app(LearningPathService::class)->orderedLessons(Course::query()->where('slug', 'python')->firstOrFail())->values();
        $this->actingAs($user);

        $this->getJson('/api/lessons/'.$lessons[1]->id)->assertForbidden()->assertJsonPath('error_code', 'lesson_locked');
        $this->getJson('/api/courses/'.$lessons[0]->chapter->course_id.'/chapters')->assertJsonPath('data.0.lessons.1.locked', true);
        $this->postJson('/api/lessons/'.$lessons[0]->id.'/complete')->assertOk()->assertJsonPath('xp_earned', 10);
        $this->postJson('/api/lessons/'.$lessons[0]->id.'/complete')->assertOk()->assertJsonPath('xp_earned', 0);
        $this->getJson('/api/lessons/'.$lessons[1]->id)->assertOk()->assertJsonPath('data.locked', false);

        $this->assertSame(10, $user->fresh()->xp);
        $this->assertSame(1, $user->fresh()->level);
        $this->assertDatabaseHas('user_achievements', ['user_id' => $user->id, 'achievement_id' => Achievement::query()->where('slug', 'first-steps')->value('id')]);
    }

    public function test_dashboard_profile_and_achievements_return_authenticated_database_data(): void
    {
        $user = User::factory()->create(['xp' => 125, 'level' => 2]);
        $lesson = Course::query()->where('slug', 'python')->firstOrFail()->lessons()->firstOrFail();
        $this->actingAs($user);
        $this->postJson('/api/lessons/'.$lesson->id.'/complete')->assertOk();

        $this->getJson('/api/dashboard')
            ->assertOk()
            ->assertJsonPath('level.level', 2)
            ->assertJsonPath('level.xp_in_level', 35)
            ->assertJsonPath('courses_started', 1)
            ->assertJsonPath('continue_learning.lesson_id', $lesson->chapter->lessons()->orderBy('order_number')->skip(1)->value('id'))
            ->assertJsonPath('recent_activity.0.type', 'lesson');
        $this->getJson('/api/profile')->assertOk()->assertJsonPath('stats.lessons_completed', 1);
        $this->getJson('/api/achievements')->assertOk()
            ->assertJsonPath('data.0.slug', 'first-steps')
            ->assertJsonPath('data.0.earned', true);
        $this->assertDatabaseCount('user_achievements', 1);
    }

    public function test_profile_updates_are_validated_and_endpoints_are_protected(): void
    {
        $user = User::factory()->create();
        $this->patchJson('/api/profile', ['name' => 'No Session', 'email' => 'no@example.com'])->assertUnauthorized();
        $this->actingAs($user)
            ->patchJson('/api/profile', ['name' => 'Quest Learner', 'email' => 'updated@example.com'])
            ->assertOk()
            ->assertJsonPath('user.name', 'Quest Learner')
            ->assertJsonPath('user.email', 'updated@example.com');
        $this->patchJson('/api/profile', ['name' => '', 'email' => 'invalid'])->assertUnprocessable();
        $this->assertDatabaseHas('users', ['id' => $user->id, 'email' => 'updated@example.com']);
    }

    public function test_progress_tracks_course_completion_and_resume_location(): void
    {
        $user = User::factory()->create();
        $lessons = app(LearningPathService::class)->orderedLessons(Course::query()->where('slug', 'python')->firstOrFail())->values();
        $this->actingAs($user);
        foreach ($lessons as $lesson) {
            $this->postJson('/api/lessons/'.$lesson->id.'/complete')->assertOk();
        }
        $this->getJson('/api/progress')->assertOk()->assertJsonPath('data.0.progress_percentage', 100)->assertJsonPath('data.0.status', 'completed');
        $this->getJson('/api/dashboard')->assertOk()->assertJsonPath('courses_completed', 1)->assertJsonPath('continue_learning', null);
        $this->assertDatabaseHas('user_achievements', ['user_id' => $user->id, 'achievement_id' => Achievement::query()->where('slug', 'course-graduate')->value('id')]);
    }

    public function test_publishing_challenges_recalculates_progress_and_points_dashboard_to_pending_quest(): void
    {
        config(['judge0.enabled' => true, 'judge0.verified' => true]);
        Http::preventStrayRequests();
        Http::fake(['https://ce.judge0.com/languages/71' => Http::response(['id' => 71])]);
        $user = User::factory()->create();
        $lessons = app(LearningPathService::class)->orderedLessons(Course::query()->where('slug', 'python')->firstOrFail())->values();
        $this->actingAs($user);
        foreach ($lessons as $lesson) {
            $this->postJson('/api/lessons/'.$lesson->id.'/complete')->assertOk();
        }
        $this->getJson('/api/dashboard')->assertOk()->assertJsonPath('continue_learning', null);
        $this->assertDatabaseHas('user_course_progress', ['user_id' => $user->id, 'progress_percentage' => 100, 'status' => 'completed']);

        app(PythonChallengeSeeder::class)->run();

        $challenge = Challenge::query()->where('title', 'Send the first signal')->firstOrFail();
        $this->assertTrue($challenge->is_published);
        $this->getJson('/api/dashboard')
            ->assertOk()
            ->assertJsonPath('continue_learning.lesson_id', $lessons[0]->id)
            ->assertJsonPath('continue_learning.challenge_id', $challenge->id)
            ->assertJsonPath('continue_learning.challenge_title', 'Send the first signal');
        $this->assertDatabaseHas('user_course_progress', ['user_id' => $user->id, 'progress_percentage' => 75, 'status' => 'in_progress']);
    }

    public function test_problem_solver_achievement_unlocks_after_three_completed_challenges(): void
    {
        $user = User::factory()->create();
        $service = app(CompleteChallengeService::class);

        foreach (Challenge::factory()->count(3)->create() as $challenge) {
            $service->complete($user, $challenge, 100);
        }

        $this->assertDatabaseHas('user_achievements', [
            'user_id' => $user->id,
            'achievement_id' => Achievement::query()->where('slug', 'problem-solver')->value('id'),
        ]);
    }

    public function test_unpublished_chapter_lessons_do_not_count_toward_course_totals_or_progress(): void
    {
        $user = User::factory()->create();
        $python = Course::query()->where('slug', 'python')->firstOrFail();
        $hiddenChapter = Chapter::factory()->create([
            'course_id' => $python->id,
            'order_number' => 99,
            'is_published' => false,
        ]);
        $hiddenLesson = Lesson::factory()->create([
            'chapter_id' => $hiddenChapter->id,
            'order_number' => 1,
            'is_published' => true,
        ]);
        $unpublishedCourse = Course::factory()->create(['is_published' => false]);
        $unpublishedChapter = Chapter::factory()->create(['course_id' => $unpublishedCourse->id, 'is_published' => true]);
        Lesson::factory()->create(['chapter_id' => $unpublishedChapter->id, 'is_published' => true]);

        $this->actingAs($user);

        $this->getJson("/api/courses/{$python->id}")
            ->assertOk()
            ->assertJsonPath('data.lessons_count', 30)
            ->assertJsonPath('data.chapters_count', 4);
        $this->getJson("/api/courses/{$python->id}/chapters")->assertOk()->assertJsonCount(4, 'data');
        $this->getJson("/api/courses/{$unpublishedCourse->id}")
            ->assertOk()
            ->assertJsonPath('data.status', 'coming_soon')
            ->assertJsonPath('data.lessons_available', false)
            ->assertJsonPath('data.lessons_count', 0)
            ->assertJsonPath('data.chapters_count', 0);
        $this->getJson("/api/courses/{$unpublishedCourse->id}/chapters")->assertOk()->assertJsonCount(0, 'data');

        $lesson = app(LearningPathService::class)->orderedLessons($python)->first();
        $this->postJson("/api/lessons/{$lesson->id}/complete")->assertOk()->assertJsonPath('course_progress.progress_percentage', 3);

        $user->lessonProgress()->create(['lesson_id' => $hiddenLesson->id, 'status' => 'completed', 'completed_at' => now()]);
        $this->postJson("/api/lessons/{$lesson->id}/complete")->assertOk()->assertJsonPath('course_progress.progress_percentage', 3);
    }
}
