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

class GridLessonBrowserRunTest extends TestCase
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
            'title' => 'First movement',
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

        $this->actingAs($this->user);
    }

    public function test_prepare_wraps_the_learner_code_in_the_world_harness(): void
    {
        $source = $this->postJson("/api/lessons/{$this->lesson->getKey()}/prepare", [
            'source_code' => 'robot.move()',
        ])
            ->assertOk()
            ->json('source');

        $this->assertStringContainsString('class __Robot', $source);
        $this->assertStringContainsString('robot.move()', $source);
        $this->assertStringContainsString(LessonSandboxService::TRACE_MARKER, $source);
        $this->assertNotNull(Cache::get($this->nonceKey()));
    }

    public function test_prepare_is_refused_for_a_lesson_without_a_world(): void
    {
        $chapter = Chapter::factory()->create(['course_id' => Course::factory()->create()->getKey()]);
        $lesson = Lesson::factory()->create([
            'chapter_id' => $chapter->getKey(),
            'order_number' => 1,
            'game_config' => null,
        ]);

        $this->postJson("/api/lessons/{$lesson->getKey()}/prepare", ['source_code' => 'print(1)'])
            ->assertStatus(422)
            ->assertJsonPath('error_code', 'not_grid');
    }

    public function test_completion_is_refused_without_a_prepared_run(): void
    {
        $token = $this->completionToken();

        $this->postJson("/api/lessons/{$this->lesson->getKey()}/complete", [
            'completion_token' => $token,
            'stdout' => $this->stdout(str_repeat('b', 32), ['success' => true, 'position' => [2, 0], 'bumps' => 0, 'trace' => []]),
        ])
            ->assertStatus(422)
            ->assertJsonPath('error_code', 'run_expired');

        $this->assertSame(0, $this->user->fresh()->xp);
    }

    public function test_completion_is_refused_when_the_harness_payload_is_missing(): void
    {
        $this->postJson("/api/lessons/{$this->lesson->getKey()}/prepare", ['source_code' => 'robot.move()'])
            ->assertOk();

        $token = $this->completionToken();

        $this->postJson("/api/lessons/{$this->lesson->getKey()}/complete", [
            'completion_token' => $token,
            'stdout' => 'robot.move()',
        ])
            ->assertStatus(422)
            ->assertJsonPath('error_code', 'trace_missing');

        $this->assertSame(0, $this->user->fresh()->xp);
    }

    public function test_completion_is_refused_when_the_marker_carries_another_runs_nonce(): void
    {
        $this->postJson("/api/lessons/{$this->lesson->getKey()}/prepare", ['source_code' => 'robot.move()'])
            ->assertOk();

        $token = $this->completionToken();

        $this->postJson("/api/lessons/{$this->lesson->getKey()}/complete", [
            'completion_token' => $token,
            'stdout' => $this->stdout(str_repeat('a', 32), ['success' => true, 'position' => [2, 0], 'bumps' => 0, 'trace' => []]),
        ])
            ->assertStatus(422)
            ->assertJsonPath('error_code', 'trace_missing');
    }

    public function test_a_trace_that_reaches_the_flag_completes_the_lesson(): void
    {
        $this->prepare();
        $trace = [['t' => 'move', 'x' => 1, 'y' => 0], ['t' => 'move', 'x' => 2, 'y' => 0]];

        $response = $this->postJson("/api/lessons/{$this->lesson->getKey()}/complete", [
            'completion_token' => $this->completionToken(),
            'stdout' => $this->stdout($this->nonce(), [
                'success' => true,
                'reason' => null,
                'position' => [2, 0],
                'facing' => 0,
                'bumps' => 0,
                'trace' => $trace,
            ]),
        ])
            ->assertOk();

        $response
            ->assertJsonPath('success', true)
            ->assertJsonPath('lesson_completed', true)
            ->assertJsonPath('xp_earned', 10)
            ->assertJsonPath('trace.1.x', 2)
            ->assertJsonPath('stdout', null);

        $this->assertTrue($this->user->fresh()->lessonProgress()->where('lesson_id', $this->lesson->getKey())->where('status', 'completed')->exists());
    }

    public function test_a_trace_that_stops_short_of_the_flag_is_rejected_by_the_server(): void
    {
        $this->prepare();

        $response = $this->postJson("/api/lessons/{$this->lesson->getKey()}/complete", [
            'completion_token' => $this->completionToken(),
            'stdout' => $this->stdout($this->nonce(), [
                'success' => true,
                'reason' => null,
                'position' => [1, 0],
                'facing' => 0,
                'bumps' => 0,
                'trace' => [['t' => 'move', 'x' => 1, 'y' => 0]],
            ]),
        ])
            ->assertOk();

        $response
            ->assertJsonPath('success', false)
            ->assertJsonPath('lesson_completed', false)
            ->assertJsonPath('xp_earned', 0)
            ->assertJsonPath('reason', 'The goal was not reached.')
            ->assertJsonPath('trace.0.x', 1);

        $this->assertSame(0, $this->user->fresh()->xp);
    }

    public function test_a_bumping_run_is_rejected_when_the_world_forbids_bumps(): void
    {
        $this->lesson->update(['game_config' => [
            'mode' => 'grid',
            'width' => 2,
            'height' => 1,
            'start' => [0, 0],
            'facing' => 0,
            'walls' => [],
            'goal' => [1, 0],
            'require_no_bumps' => true,
        ]]);
        $this->prepare();

        $response = $this->postJson("/api/lessons/{$this->lesson->getKey()}/complete", [
            'completion_token' => $this->completionToken(),
            'stdout' => $this->stdout($this->nonce(), [
                'success' => false,
                'reason' => 'The robot bumped into a wall.',
                'position' => [1, 0],
                'facing' => 1,
                'bumps' => 1,
                'trace' => [
                    ['t' => 'move', 'x' => 1, 'y' => 0],
                    ['t' => 'turn', 'facing' => 1],
                    ['t' => 'bump', 'x' => 1, 'y' => 0],
                ],
            ]),
        ])
            ->assertOk();

        $response
            ->assertJsonPath('success', false)
            ->assertJsonPath('xp_earned', 0)
            ->assertJsonPath('reason', 'The character bumped into a wall.');

        $this->assertSame(0, $this->user->fresh()->xp);
    }

    private function prepare(): void
    {
        $this->postJson("/api/lessons/{$this->lesson->getKey()}/prepare", ['source_code' => 'robot.move()'])
            ->assertOk();
    }

    private function completionToken(): string
    {
        return $this->getJson("/api/lessons/{$this->lesson->getKey()}")
            ->assertOk()
            ->json('completion_token');
    }

    private function nonce(): string
    {
        $nonce = Cache::get($this->nonceKey());

        $this->assertIsString($nonce);

        return $nonce;
    }

    private function nonceKey(): string
    {
        return sprintf('lesson-grid-run:%d:%d', $this->user->getKey(), $this->lesson->getKey());
    }

    /** @param array<string, mixed> $payload */
    private function stdout(string $nonce, array $payload): string
    {
        return "\n".LessonSandboxService::TRACE_MARKER.$nonce.json_encode($payload);
    }
}
