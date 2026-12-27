<?php

namespace Tests\Feature;

use App\Models\Challenge;
use App\Models\Course;
use App\Models\User;
use App\Services\CompleteChallengeService;
use Database\Seeders\CourseSeeder;
use Illuminate\Foundation\Testing\LazilyRefreshDatabase;
use Tests\TestCase;

class QuestLineLearningTest extends TestCase
{
    use LazilyRefreshDatabase;

    public function test_a_user_can_register_and_the_session_is_persisted_for_the_user_endpoint(): void
    {
        $response = $this->withHeader('Origin', 'http://localhost:8000')->postJson('/api/register', [
            'name' => 'Ari Learner',
            'email' => 'ari@example.com',
            'password' => 'questline-password',
            'password_confirmation' => 'questline-password',
        ]);

        $response->assertCreated()->assertJsonPath('user.name', 'Ari Learner');
        $this->assertAuthenticatedAs(User::query()->where('email', 'ari@example.com')->firstOrFail(), 'web');

        $this->withHeader('Origin', 'http://localhost:8000')
            ->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('user.email', 'ari@example.com');
    }

    public function test_authentication_is_stateful_for_the_current_application_host(): void
    {
        $host = 'http://idn-questline.test';

        $this->withHeader('Origin', $host)
            ->postJson($host.'/api/register', [
                'name' => 'Host Learner',
                'email' => 'host@example.com',
                'password' => 'questline-password',
                'password_confirmation' => 'questline-password',
            ])
            ->assertCreated()
            ->assertJsonPath('user.email', 'host@example.com');

        $this->withHeader('Origin', $host)
            ->getJson($host.'/api/user')
            ->assertOk()
            ->assertJsonPath('user.email', 'host@example.com');

        $this->withHeader('Origin', $host)->postJson($host.'/api/logout')->assertNoContent();
        $this->assertGuest('web');

        $this->withHeader('Origin', $host)
            ->postJson($host.'/api/login', ['email' => 'host@example.com', 'password' => 'questline-password'])
            ->assertOk()
            ->assertJsonPath('user.email', 'host@example.com');
        $this->assertAuthenticated('web');
    }

    public function test_a_user_can_log_in_and_log_out(): void
    {
        $user = User::factory()->create();

        $this->withHeader('Origin', 'http://localhost:8000')
            ->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])
            ->assertOk()
            ->assertJsonPath('user.id', $user->id);
        $this->assertAuthenticatedAs($user, 'web');

        $this->withHeader('Origin', 'http://localhost:8000')->postJson('/api/logout')->assertNoContent();
        $this->assertGuest('web');
        $this->withHeader('Origin', 'http://localhost:8000')->getJson('/api/user')->assertUnauthorized();
    }

    public function test_learning_endpoints_require_an_authenticated_user(): void
    {
        $this->getJson('/api/user')->assertUnauthorized();
        $this->getJson('/api/progress')->assertUnauthorized();
        $this->getJson('/api/lessons/1')->assertUnauthorized();
        $this->postJson('/api/lessons/1/complete')->assertUnauthorized();
        $this->getJson('/api/challenges/1')->assertUnauthorized();
        $this->getJson('/api/submissions')->assertUnauthorized();
    }

    public function test_courses_and_their_published_chapters_and_lessons_are_retrievable(): void
    {
        app(CourseSeeder::class)->run();
        $python = Course::query()->where('slug', 'python-fundamentals')->firstOrFail();

        $this->getJson('/api/courses')
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonPath('data.0.title', 'Python Fundamentals')
            ->assertJsonPath('data.0.is_published', true)
            ->assertJsonPath('data.1.title', 'HTML & CSS Fundamentals')
            ->assertJsonPath('data.2.title', 'JavaScript Fundamentals');

        $this->getJson("/api/courses/{$python->id}")
            ->assertOk()
            ->assertJsonPath('data.lessons_count', 5)
            ->assertJsonPath('data.status', 'available')
            ->assertJsonPath('data.lessons_available', true);

        $this->getJson("/api/courses/{$python->id}/chapters")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonCount(5, 'data.0.lessons')
            ->assertJsonPath('data.0.lessons.0.title', 'Variables: Store robot energy');
    }

    public function test_an_authenticated_user_can_read_a_lesson_and_complete_it_idempotently(): void
    {
        app(CourseSeeder::class)->run();
        $user = User::factory()->create();
        $lesson = Course::query()->where('slug', 'python-fundamentals')->firstOrFail()->lessons()->firstOrFail();
        $this->withHeader('Origin', 'http://localhost:8000')->actingAs($user);

        $this->getJson("/api/lessons/{$lesson->id}")
            ->assertOk()
            ->assertJsonPath('data.learning_objective', 'Create and update named values, then use their values in a program.')
            ->assertJsonPath('data.completed', false);

        $this->postJson("/api/lessons/{$lesson->id}/complete")
            ->assertOk()
            ->assertJsonPath('lesson.completed', true)
            ->assertJsonPath('course_progress.progress_percentage', 20);
        $this->postJson("/api/lessons/{$lesson->id}/complete")
            ->assertOk()
            ->assertJsonPath('course_progress.progress_percentage', 20);

        $this->getJson("/api/courses/{$lesson->chapter->course_id}/chapters")
            ->assertOk()
            ->assertJsonPath('data.0.lessons.0.completed', true);
        $catalog = $this->getJson('/api/courses')->assertOk()->json('data');
        $pythonProgress = collect($catalog)->firstWhere('id', $lesson->chapter->course_id);
        $this->assertSame(20, $pythonProgress['progress_percentage']);

        $this->assertDatabaseCount('user_lesson_progress', 1);
        $this->assertDatabaseHas('user_course_progress', [
            'user_id' => $user->id,
            'course_id' => $lesson->chapter->course_id,
            'progress_percentage' => 20,
        ]);
    }

    public function test_lesson_progress_survives_logout_and_a_new_login(): void
    {
        app(CourseSeeder::class)->run();
        $user = User::factory()->create();
        $lesson = Course::query()->where('slug', 'python-fundamentals')->firstOrFail()->lessons()->firstOrFail();
        $this->withHeader('Origin', 'http://localhost:8000')->actingAs($user);
        $this->postJson("/api/lessons/{$lesson->id}/complete")->assertOk();
        $this->postJson('/api/logout')->assertNoContent();

        $this->withHeader('Origin', 'http://localhost:8000')
            ->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])
            ->assertOk();

        $this->getJson('/api/progress')
            ->assertOk()
            ->assertJsonPath('data.0.progress_percentage', 20)
            ->assertJsonPath('data.0.course.title', 'Python Fundamentals');
    }

    public function test_locked_lessons_expose_the_learning_objective_but_hide_lesson_content(): void
    {
        app(CourseSeeder::class)->run();
        $user = User::factory()->create();
        $python = Course::query()->where('slug', 'python-fundamentals')->firstOrFail();
        $lessons = $python->lessons()->orderBy('lessons.order_number')->get();
        $this->actingAs($user);

        $response = $this->getJson("/api/courses/{$python->id}/chapters")
            ->assertOk()
            ->assertJsonPath('data.0.lessons.1.locked', true)
            ->assertJsonPath('data.0.lessons.1.learning_objective', $lessons[1]->learning_objective);

        $lockedLesson = collect($response->json('data.0.lessons'))->firstWhere('id', $lessons[1]->id);
        $this->assertArrayNotHasKey('content', $lockedLesson);
        $this->assertArrayNotHasKey('example_code', $lockedLesson);
        $this->assertArrayNotHasKey('expected_output', $lockedLesson);
    }

    public function test_challenge_progress_records_attempts_and_awards_xp_only_once(): void
    {
        $user = User::factory()->create();
        $challenge = Challenge::factory()->create(['xp_reward' => 75]);
        $service = app(CompleteChallengeService::class);

        $service->complete($user, $challenge, 80);
        $progress = $service->complete($user, $challenge, 100);

        $this->assertSame(75, $user->fresh()->xp);
        $this->assertSame('completed', $progress->status);
        $this->assertSame(2, $progress->attempts);
        $this->assertSame(100, $progress->best_score);
        $this->assertDatabaseCount('user_challenge_progress', 1);
    }
}
