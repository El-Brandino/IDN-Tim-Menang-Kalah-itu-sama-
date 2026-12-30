<?php

namespace Tests;

use App\Models\Lesson;
use App\Services\Judge0PublicationGate;
use App\Services\LessonSandboxService;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Testing\TestResponse;

abstract class TestCase extends BaseTestCase
{
    /**
     * Complete a lesson the way the app does: load the lesson page for its
     * signed completion token, then post it back. Use postJson directly for
     * the paths that must fail before a token can exist (locked, missing,
     * unauthenticated).
     */
    protected function completeLesson(int $lessonId, array $data = []): TestResponse
    {
        $token = $this->getJson("/api/lessons/{$lessonId}")
            ->assertOk()
            ->json('completion_token');

        return $this->postJson("/api/lessons/{$lessonId}/complete", array_merge(
            ['completion_token' => $token],
            $this->completionEvidence($lessonId),
            $data,
        ));
    }

    /**
     * The server checks a browser completion against the lesson's world or its
     * expected output, so a test completing a lesson has to claim that
     * evidence too.
     *
     * @return array<string, mixed>
     */
    private function completionEvidence(int $lessonId): array
    {
        $lesson = Lesson::query()->find($lessonId);

        if ($lesson === null) {
            return [];
        }

        $config = is_array($lesson->game_config) ? $lesson->game_config : [];

        if (($config['mode'] ?? null) === 'grid') {
            return ['stdout' => $this->gridEvidence($lesson, $config)];
        }

        if ($lesson->expected_output === null) {
            return [];
        }

        return ['stdout' => (string) $lesson->expected_output];
    }

    /**
     * Claim a grid completion the way a browser run would: ask the server for
     * the run nonce, then post the trace of a program that solves the maze.
     *
     * @param  array<string, mixed>  $config
     */
    private function gridEvidence(Lesson $lesson, array $config): string
    {
        $this->postJson("/api/lessons/{$lesson->getKey()}/prepare", ['source_code' => 'tank.move()'])
            ->assertOk();

        $nonce = Cache::get(sprintf('lesson-grid-run:%d:%d', auth()->id(), $lesson->getKey()));

        $this->assertIsString($nonce);

        return "\n".LessonSandboxService::TRACE_MARKER.$nonce.json_encode([
            'trace' => $this->solveGrid($config),
        ]);
    }

    /**
     * Breadth-first walk of the lesson's maze, returning the harness events
     * (moves and turns, never into a wall) that reach the goal. Both loops
     * are hard-capped so a bad config can never hang the suite.
     *
     * @param  array<string, mixed>  $config
     * @return array<int, array<string, mixed>>
     */
    private function solveGrid(array $config): array
    {
        $width = (int) ($config['width'] ?? 0);
        $height = (int) ($config['height'] ?? 0);
        $goal = [(int) data_get($config, 'goal.0'), (int) data_get($config, 'goal.1')];
        $start = [
            (int) data_get($config, 'start.0'),
            (int) data_get($config, 'start.1'),
            (int) ($config['facing'] ?? 0),
        ];

        $walls = [];
        foreach ((array) ($config['walls'] ?? []) as $wall) {
            $walls[implode(',', array_map('intval', array_values((array) $wall)))] = true;
        }

        $directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
        $queue = [$start];
        $links = [implode(',', $start) => null];
        $endKey = null;

        for ($guard = 0; $guard < 5000 && $queue !== []; $guard++) {
            $state = array_shift($queue);
            [$x, $y, $facing] = $state;

            if ($x === $goal[0] && $y === $goal[1]) {
                $endKey = implode(',', $state);
                break;
            }

            [$dx, $dy] = $directions[$facing];
            $ahead = [$x + $dx, $y + $dy];
            $steps = [];

            if ($ahead[0] >= 0 && $ahead[0] < $width && $ahead[1] >= 0 && $ahead[1] < $height
                && ! isset($walls[implode(',', $ahead)])) {
                $steps[] = [$ahead[0], $ahead[1], $facing, ['t' => 'move', 'x' => $ahead[0], 'y' => $ahead[1]]];
            }

            $steps[] = [$x, $y, ($facing + 3) % 4, ['t' => 'turn', 'facing' => ($facing + 3) % 4]];
            $steps[] = [$x, $y, ($facing + 1) % 4, ['t' => 'turn', 'facing' => ($facing + 1) % 4]];

            foreach ($steps as [$nextX, $nextY, $nextFacing, $event]) {
                $key = implode(',', [$nextX, $nextY, $nextFacing]);

                if (array_key_exists($key, $links)) {
                    continue;
                }

                $links[$key] = [implode(',', $state), $event];
                $queue[] = [$nextX, $nextY, $nextFacing];
            }
        }

        if ($endKey === null) {
            $this->fail('The grid lesson has no solution from its configured start.');
        }

        $trace = [];

        for ($guard = 0; $guard < 5000; $guard++) {
            $link = $links[$endKey] ?? null;

            if ($link === null) {
                break;
            }

            [$endKey, $event] = $link;
            array_unshift($trace, $event);
        }

        return $trace;
    }

    /**
     * Stub Judge0 so the live publication probe passes while leaving all
     * non-probe traffic (challenge runs) available for later test fakes.
     */
    protected function fakeJudge0Probe(): void
    {
        $baseUrl = rtrim((string) config('judge0.url'), '/');

        Http::preventStrayRequests();
        Http::fake(function (Request $request) use ($baseUrl) {
            if (str_starts_with($request->url(), $baseUrl.'/languages/')) {
                return Http::response(['id' => 71]);
            }

            if (str_starts_with($request->url(), $baseUrl.'/submissions?')
                && ($request->data()['source_code'] ?? null) === Judge0PublicationGate::PROBE_SOURCE) {
                return Http::response(['token' => 'probe-token'], 201);
            }

            if (str_starts_with($request->url(), $baseUrl.'/submissions/probe-token')) {
                return Http::response([
                    'status' => ['id' => 3, 'description' => 'Accepted'],
                    'stdout' => Judge0PublicationGate::PROBE_EXPECTED_OUTPUT."\n",
                    'time' => '0.01',
                ]);
            }

            return null;
        });
    }
}
