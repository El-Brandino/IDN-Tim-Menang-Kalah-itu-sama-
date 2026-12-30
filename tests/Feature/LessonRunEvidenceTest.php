<?php

namespace Tests\Feature;

use App\Models\Chapter;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\User;
use App\Services\LessonSandboxService;
use Illuminate\Foundation\Testing\LazilyRefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

class LessonRunEvidenceTest extends TestCase
{
    use LazilyRefreshDatabase;

    private User $user;

    private Lesson $lesson;

    protected function setUp(): void
    {
        parent::setUp();

        $course = Course::factory()->create();
        $chapter = Chapter::factory()->create(['course_id' => $course->getKey()]);
        $this->user = User::factory()->create();
        $this->lesson = Lesson::factory()->create([
            'chapter_id' => $chapter->getKey(),
            'order_number' => 1,
            'title' => 'Say hello',
            'expected_output' => 'hello',
        ]);

        $this->actingAs($this->user);
    }

    public function test_a_completion_without_claimed_output_is_refused(): void
    {
        $token = $this->getJson("/api/lessons/{$this->lesson->getKey()}")
            ->assertOk()
            ->json('completion_token');

        $this->postJson("/api/lessons/{$this->lesson->getKey()}/complete", [
            'completion_token' => $token,
        ])
            ->assertStatus(422)
            ->assertJsonPath('error_code', 'run_evidence_missing');

        $this->assertSame(0, $this->user->fresh()->xp);
    }

    public function test_a_completion_claiming_the_wrong_output_is_refused(): void
    {
        $this->completeLesson($this->lesson->getKey(), ['stdout' => 'goodbye'])
            ->assertStatus(422)
            ->assertJsonPath('error_code', 'output_mismatch');

        $this->assertSame(0, $this->user->fresh()->xp);
    }

    public function test_a_completion_claiming_the_expected_output_is_accepted(): void
    {
        $this->completeLesson($this->lesson->getKey(), ['stdout' => "hello\n"])
            ->assertOk()
            ->assertJsonPath('xp_earned', 10);
    }

    public function test_a_trace_that_does_not_follow_the_world_is_refused(): void
    {
        $grid = $this->gridLesson();
        $this->prepare($grid);

        $this->postJson("/api/lessons/{$grid->getKey()}/complete", [
            'completion_token' => $this->token($grid),
            'stdout' => $this->stdout($grid, [['t' => 'move', 'x' => 2, 'y' => 0]]),
        ])
            ->assertStatus(422)
            ->assertJsonPath('error_code', 'trace_invalid');

        $this->assertSame(0, $this->user->fresh()->xp);
    }

    public function test_a_trace_with_more_steps_than_the_server_replays_is_refused(): void
    {
        config(['judge0.max_output_chars' => 50000, 'pyodide.max_output_chars' => 50000]);

        $grid = $this->gridLesson();
        $this->prepare($grid);

        $trace = array_fill(0, 1001, ['x']);

        $this->postJson("/api/lessons/{$grid->getKey()}/complete", [
            'completion_token' => $this->token($grid),
            'stdout' => $this->stdout($grid, $trace),
        ])
            ->assertStatus(422)
            ->assertJsonPath('error_code', 'trace_too_large');
    }

    public function test_a_run_producing_more_output_than_the_server_accepts_is_refused(): void
    {
        $grid = $this->gridLesson();
        $this->prepare($grid);

        $this->postJson("/api/lessons/{$grid->getKey()}/complete", [
            'completion_token' => $this->token($grid),
            'stdout' => str_repeat('a', 5000),
        ])
            ->assertStatus(422)
            ->assertJsonPath('error_code', 'output_too_large');
    }

    public function test_lesson_pages_are_rate_limited(): void
    {
        for ($attempt = 0; $attempt < 30; $attempt++) {
            $this->getJson("/api/lessons/{$this->lesson->getKey()}")->assertOk();
        }

        $this->getJson("/api/lessons/{$this->lesson->getKey()}")
            ->assertStatus(429);
    }

    private function gridLesson(): Lesson
    {
        $chapter = Chapter::factory()->create(['course_id' => Course::factory()->create()->getKey()]);

        return Lesson::factory()->create([
            'chapter_id' => $chapter->getKey(),
            'order_number' => 1,
            'title' => 'First movement',
            'expected_output' => null,
            'game_config' => [
                'mode' => 'grid',
                'width' => 3,
                'height' => 1,
                'start' => [0, 0],
                'facing' => 0,
                'walls' => [],
                'goal' => [2, 0],
                'require_no_bumps' => true,
            ],
        ]);
    }

    private function prepare(Lesson $lesson): void
    {
        $this->postJson("/api/lessons/{$lesson->getKey()}/prepare", ['source_code' => 'robot.move()'])
            ->assertOk();
    }

    private function token(Lesson $lesson): string
    {
        return $this->getJson("/api/lessons/{$lesson->getKey()}")
            ->assertOk()
            ->json('completion_token');
    }

    /** @param array<int, mixed> $trace */
    private function stdout(Lesson $lesson, array $trace): string
    {
        $key = sprintf('lesson-grid-run:%d:%d', $this->user->getKey(), $lesson->getKey());
        $nonce = Cache::get($key);

        $this->assertIsString($nonce);

        return "\n".LessonSandboxService::TRACE_MARKER.$nonce.json_encode(['trace' => $trace]);
    }
}
