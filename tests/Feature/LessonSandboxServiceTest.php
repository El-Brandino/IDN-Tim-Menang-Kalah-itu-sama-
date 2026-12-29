<?php

namespace Tests\Feature;

use App\Models\Chapter;
use App\Models\Course;
use App\Models\Lesson;
use App\Services\LessonSandboxService;
use Illuminate\Foundation\Testing\LazilyRefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class LessonSandboxServiceTest extends TestCase
{
    use LazilyRefreshDatabase;

    private const GRID_CONFIG = [
        'mode' => 'grid',
        'width' => 3,
        'height' => 3,
        'start' => [0, 0],
        'goal' => [1, 0],
        'walls' => [],
    ];

    public function test_output_mode_accepts_matching_output_and_rejects_mismatches(): void
    {
        config(['judge0.enabled' => true, 'judge0.verified' => true, 'judge0.poll_interval_microseconds' => 0]);
        $lesson = $this->lesson(['expected_output' => '75']);
        $result = ['status' => ['id' => 3, 'description' => 'Accepted'], 'stdout' => "75\n", 'time' => '0.02'];
        $this->fakeLessonRunner(function (string $source) use (&$result): array {
            return $result;
        });

        $accepted = app(LessonSandboxService::class)->run($lesson, 'print(75)');

        $this->assertTrue($accepted['success']);
        $this->assertSame('output', $accepted['mode']);
        $this->assertSame('accepted', $accepted['status']);
        $this->assertSame("75\n", $accepted['stdout']);
        $this->assertNull($accepted['reason']);

        $result['stdout'] = "74\n";
        $mismatch = app(LessonSandboxService::class)->run($lesson, 'print(74)');

        $this->assertFalse($mismatch['success']);
        $this->assertSame('wrong_answer', $mismatch['status']);
        $this->assertSame('Your output did not match the expected result.', $mismatch['reason']);

        $result['status'] = ['id' => 5, 'description' => 'Time Limit Exceeded'];
        $timedOut = app(LessonSandboxService::class)->run($lesson, 'while True: pass');

        $this->assertFalse($timedOut['success']);
        $this->assertSame('time_limit', $timedOut['status']);
        $this->assertSame('Your code exceeded the execution time limit.', $timedOut['reason']);
    }

    public function test_grid_mode_parses_the_trusted_trace_and_hides_the_harness_marker_from_stdout(): void
    {
        config(['judge0.enabled' => true, 'judge0.verified' => true, 'judge0.poll_interval_microseconds' => 0]);
        $lesson = $this->lesson(['game_config' => self::GRID_CONFIG]);
        $submittedSource = null;
        $trace = [
            'trace' => [['t' => 'move', 'x' => 1, 'y' => 0]],
            'success' => true,
            'reason' => null,
            'bumps' => 0,
            'position' => [1, 0],
            'facing' => 0,
        ];
        $this->fakeLessonRunner(function (string $source) use ($trace): array {
            return [
                'status' => ['id' => 3, 'description' => 'Accepted'],
                'stdout' => "moving\n\n".LessonSandboxService::TRACE_MARKER.$this->nonceFrom($source).json_encode($trace)."\n",
                'time' => '0.03',
            ];
        }, $submittedSource);

        $result = app(LessonSandboxService::class)->run($lesson, "print('moving')\nrobot.move()");

        $this->assertTrue($result['success']);
        $this->assertSame('grid', $result['mode']);
        $this->assertSame('accepted', $result['status']);
        $this->assertSame('moving', $result['stdout']);
        $this->assertStringNotContainsString(LessonSandboxService::TRACE_MARKER, (string) $result['stdout']);
        $this->assertSame($trace['trace'], $result['trace']);
        $this->assertNull($result['reason']);
        $this->assertIsString($submittedSource);
        $this->assertStringContainsString('robot.move()', $submittedSource);
    }

    public function test_grid_mode_ignores_a_forged_trace_marker_printed_by_learner_code(): void
    {
        config(['judge0.enabled' => true, 'judge0.verified' => true, 'judge0.poll_interval_microseconds' => 0]);
        $lesson = $this->lesson(['game_config' => self::GRID_CONFIG]);
        $forged = LessonSandboxService::TRACE_MARKER.json_encode([
            'trace' => [['t' => 'move', 'x' => 1, 'y' => 0]],
            'success' => true,
            'reason' => null,
        ]);
        $this->fakeLessonRunner(fn (string $source) => [
            'status' => ['id' => 3, 'description' => 'Accepted'],
            'stdout' => $forged."\n",
            'time' => '0.01',
        ]);

        $result = app(LessonSandboxService::class)->run($lesson, "print('forged')\nimport os\nos._exit(0)");

        $this->assertFalse($result['success']);
        $this->assertSame('grid', $result['mode']);
        $this->assertSame('wrong_answer', $result['status']);
        $this->assertSame('Your program finished before completing the level.', $result['reason']);
        $this->assertNull($result['trace']);
        $this->assertSame($forged, $result['stdout']);
    }

    public function test_grid_mode_keeps_learner_output_before_the_trusted_trace_marker(): void
    {
        config(['judge0.enabled' => true, 'judge0.verified' => true, 'judge0.poll_interval_microseconds' => 0]);
        $lesson = $this->lesson(['game_config' => self::GRID_CONFIG]);
        $forged = LessonSandboxService::TRACE_MARKER.json_encode(['success' => true, 'trace' => []]);
        $this->fakeLessonRunner(function (string $source) use ($forged): array {
            $trusted = LessonSandboxService::TRACE_MARKER.$this->nonceFrom($source).json_encode([
                'trace' => [['t' => 'bump', 'x' => 0, 'y' => 0]],
                'success' => false,
                'reason' => 'The robot bumped into a wall.',
                'bumps' => 1,
                'position' => [0, 0],
                'facing' => 0,
            ]);

            return [
                'status' => ['id' => 3, 'description' => 'Accepted'],
                'stdout' => $forged."\n\n".$trusted."\n",
                'time' => '0.02',
            ];
        });

        $result = app(LessonSandboxService::class)->run($lesson, "print('fake')");

        $this->assertFalse($result['success']);
        $this->assertSame('wrong_answer', $result['status']);
        $this->assertSame('The robot bumped into a wall.', $result['reason']);
        $this->assertSame($forged, $result['stdout']);
        $this->assertSame([['t' => 'bump', 'x' => 0, 'y' => 0]], $result['trace']);
    }

    public function test_grid_mode_uses_a_fresh_nonce_for_each_run(): void
    {
        config(['judge0.enabled' => true, 'judge0.verified' => true, 'judge0.poll_interval_microseconds' => 0]);
        $lesson = $this->lesson(['game_config' => self::GRID_CONFIG]);
        $sources = [];
        $this->fakeLessonRunner(function (string $source) use (&$sources): array {
            $sources[] = $source;

            return [
                'status' => ['id' => 3, 'description' => 'Accepted'],
                'stdout' => LessonSandboxService::TRACE_MARKER.$this->nonceFrom($source).json_encode([
                    'trace' => [],
                    'success' => true,
                    'reason' => null,
                ])."\n",
                'time' => '0.01',
            ];
        });

        app(LessonSandboxService::class)->run($lesson, 'robot.move()');
        app(LessonSandboxService::class)->run($lesson, 'robot.move()');

        $this->assertCount(2, $sources);
        $this->assertNotSame($this->nonceFrom($sources[0]), $this->nonceFrom($sources[1]));
    }

    /** @param array<string, mixed> $attributes */
    private function lesson(array $attributes = []): Lesson
    {
        $course = Course::factory()->create(['language' => 'python']);
        $chapter = Chapter::factory()->create(['course_id' => $course->id]);

        return Lesson::factory()->create(array_merge(['chapter_id' => $chapter->id], $attributes));
    }

    /** @param callable(string): array<string, mixed> $pollResult */
    private function fakeLessonRunner(callable $pollResult, ?string &$submittedSource = null): void
    {
        Http::preventStrayRequests();
        Http::fake(function (Request $request) use ($pollResult, &$submittedSource) {
            if (str_starts_with($request->url(), 'https://ce.judge0.com/submissions?')) {
                $submittedSource = (string) ($request->data()['source_code'] ?? '');

                return Http::response(['token' => 'lesson-token'], 201);
            }

            if (str_starts_with($request->url(), 'https://ce.judge0.com/submissions/lesson-token')) {
                return Http::response($pollResult($submittedSource ?? ''));
            }

            return null;
        });
    }

    private function nonceFrom(string $source): string
    {
        $this->assertSame(1, preg_match('/'.preg_quote(LessonSandboxService::TRACE_MARKER, '/').'([0-9a-f]{32})/', $source, $matches));

        return $matches[1];
    }
}
