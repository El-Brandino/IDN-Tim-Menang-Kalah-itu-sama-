<?php

namespace Tests\Feature;

use App\Models\Achievement;
use App\Models\Course;
use App\Models\User;
use Database\Seeders\AchievementSeeder;
use Database\Seeders\CourseSeeder;
use Illuminate\Foundation\Testing\LazilyRefreshDatabase;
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
        $lessons = Course::query()->where('slug', 'python-fundamentals')->firstOrFail()->lessons()->orderBy('order_number')->get();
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
        $lesson = Course::query()->where('slug', 'python-fundamentals')->firstOrFail()->lessons()->firstOrFail();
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
        $lessons = Course::query()->where('slug', 'python-fundamentals')->firstOrFail()->lessons()->orderBy('order_number')->get();
        $this->actingAs($user);
        foreach ($lessons as $lesson) {
            $this->postJson('/api/lessons/'.$lesson->id.'/complete')->assertOk();
        }
        $this->getJson('/api/progress')->assertOk()->assertJsonPath('data.0.progress_percentage', 100)->assertJsonPath('data.0.status', 'completed');
        $this->getJson('/api/dashboard')->assertOk()->assertJsonPath('courses_completed', 1)->assertJsonPath('continue_learning', null);
        $this->assertDatabaseHas('user_achievements', ['user_id' => $user->id, 'achievement_id' => Achievement::query()->where('slug', 'course-graduate')->value('id')]);
    }
}
