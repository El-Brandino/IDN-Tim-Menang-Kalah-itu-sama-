<?php

namespace App\Services;

use App\Models\Lesson;

class LessonSandboxService
{
    /** Marker the injected harness appends after the learner's code has run. */
    public const TRACE_MARKER = '##QUESTLINE##';

    public function __construct(private ChallengeRunnerService $runner) {}

    /**
     * Run learner code for a lesson and decide whether the goal was reached.
     *
     * @param  array<string, mixed>  $config
     * @return array{mode: string, success: bool, status: string, stdout: ?string, stderr: ?string, trace: ?array<int, mixed>, reason: ?string, execution_time: ?int}
     */
    public function run(Lesson $lesson, string $sourceCode): array
    {
        $config = is_array($lesson->game_config) ? $lesson->game_config : [];

        return ($config['mode'] ?? null) === 'grid'
            ? $this->runGrid($lesson, $sourceCode, $config)
            : $this->runOutput($lesson, $sourceCode);
    }

    /**
     * Wrap learner code for a grid lesson that will run in the browser. The
     * caller owns the nonce so the same value can later read the trace back
     * out of the stdout the browser posts to /complete.
     *
     * @param  array<string, mixed>  $config
     */
    public function prepareForBrowser(string $sourceCode, array $config, string $nonce): string
    {
        return $this->wrap($sourceCode, $config, $nonce);
    }

    /**
     * Read a browser run's trace out of the stdout the harness wrote. The goal
     * decision belongs to GridTraceValidator, which replays the steps against
     * the world instead of trusting the payload's own verdict.
     *
     * @return array{trace: array<int, mixed>, stdout: ?string}|null
     */
    public function gridOutcome(string $stdout, string $nonce): ?array
    {
        $userOutput = null;
        $payload = $this->traceFrom($stdout, $nonce, $userOutput);

        if ($payload === null) {
            return null;
        }

        return [
            'trace' => is_array($payload['trace'] ?? null) ? $payload['trace'] : [],
            'stdout' => $userOutput,
        ];
    }

    /** Compare a claimed output against the lesson's expected output the same way a server run does. */
    public function outputMatches(string $claimed, string $expected): bool
    {
        return $this->normalize($claimed) === $this->normalize($expected);
    }

    /**
     * World 1 mode: the program runs as written and its output is compared
     * against the lesson's expected output.
     *
     * @return array{mode: string, success: bool, status: string, stdout: ?string, stderr: ?string, trace: ?array<int, mixed>, reason: ?string, execution_time: ?int}
     */
    private function runOutput(Lesson $lesson, string $sourceCode): array
    {
        $result = $this->runner->runOnce($sourceCode, $this->language($lesson));
        $payload = $this->basePayload('output', $result);

        if ($result['status'] !== 'accepted') {
            return array_merge($payload, ['success' => false, 'status' => $result['status'], 'reason' => $this->statusReason($result['status'])]);
        }

        $expected = $lesson->expected_output;
        if ($expected === null) {
            return $payload + ['success' => true, 'status' => 'accepted', 'reason' => null];
        }

        $matches = $this->normalize($result['stdout']) === $this->normalize((string) $expected);

        return $matches
            ? array_merge($payload, ['success' => true, 'status' => 'accepted', 'reason' => null])
            : array_merge($payload, ['success' => false, 'status' => 'wrong_answer', 'reason' => 'Your output did not match the expected result.']);
    }

    /**
     * World 2+ mode: the game prelude is injected around the learner's code so
     * every world change passes through the game API, then the goal is checked
     * against the final world state.
     *
     * @param  array<string, mixed>  $config
     * @return array{mode: string, success: bool, status: string, stdout: ?string, stderr: ?string, trace: ?array<int, mixed>, reason: ?string, execution_time: ?int}
     */
    private function runGrid(Lesson $lesson, string $sourceCode, array $config): array
    {
        $nonce = bin2hex(random_bytes(16));
        $result = $this->runner->runOnce($this->wrap($sourceCode, $config, $nonce), $this->language($lesson));
        $payload = $this->basePayload('grid', $result);

        if ($result['status'] !== 'accepted') {
            return array_merge($payload, ['success' => false, 'status' => $result['status'], 'reason' => $this->statusReason($result['status'])]);
        }

        $trace = $this->traceFrom($result['stdout'], $nonce, $userOutput);

        if ($trace === null) {
            return array_merge($payload, ['stdout' => $userOutput, 'success' => false, 'status' => 'wrong_answer', 'reason' => 'Your program finished before completing the level.']);
        }

        $success = (bool) data_get($trace, 'success', false);

        return array_merge($payload, [
            'stdout' => $userOutput,
            'trace' => is_array(data_get($trace, 'trace')) ? data_get($trace, 'trace') : [],
            'success' => $success,
            'status' => $success ? 'accepted' : 'wrong_answer',
            'reason' => $success ? null : (string) (data_get($trace, 'reason') ?? 'The goal was not reached.'),
        ]);
    }

    /**
     * @param  array<string, mixed>  $result
     * @return array{mode: string, stdout: ?string, stderr: ?string, trace: ?array<int, mixed>, execution_time: ?int}
     */
    private function basePayload(string $mode, array $result): array
    {
        $stdout = (string) $result['stdout'];
        if (strlen($stdout) > (int) config('judge0.max_output_chars')) {
            $stdout = mb_substr($stdout, 0, (int) config('judge0.max_output_chars'));
        }

        return [
            'mode' => $mode,
            'stdout' => $stdout === '' ? null : $stdout,
            'stderr' => $result['stderr'],
            'trace' => null,
            'execution_time' => $result['execution_time'],
        ];
    }

    /**
     * Wrap learner code in the game prelude, run it, and split the harness
     * payload from the learner's own output.
     *
     * @param  array<string, mixed>  $config
     */
    private function wrap(string $sourceCode, array $config, string $nonce): string
    {
        $encoded = base64_encode((string) json_encode($config));
        $template = <<<'PYTHON'
import json as __json, sys as __sys
__CFG = __json.loads(__import__('base64').b64decode('__ENCODED__').decode('utf-8'))

class __Robot:
    __DIRS = [(1, 0), (0, 1), (-1, 0), (0, -1)]

    def __init__(self, cfg):
        self.x = int(cfg['start'][0])
        self.y = int(cfg['start'][1])
        self.facing = int(cfg.get('facing', 0))
        self.walls = {tuple(w) for w in cfg.get('walls', [])}
        self.width = int(cfg['width'])
        self.height = int(cfg['height'])
        self.trace = []
        self.bumps = 0

    def move(self):
        dx, dy = self.__DIRS[self.facing]
        nx, ny = self.x + dx, self.y + dy
        if not (0 <= nx < self.width and 0 <= ny < self.height) or (nx, ny) in self.walls:
            self.bumps += 1
            self.trace.append({'t': 'bump', 'x': self.x, 'y': self.y})
            return
        self.x, self.y = nx, ny
        self.trace.append({'t': 'move', 'x': nx, 'y': ny})

    def turn_left(self):
        self.facing = (self.facing + 3) % 4
        self.trace.append({'t': 'turn', 'facing': self.facing})

    def turn_right(self):
        self.facing = (self.facing + 1) % 4
        self.trace.append({'t': 'turn', 'facing': self.facing})

robot = __Robot(__CFG)

__LEARNER_CODE__
__reached = (robot.x, robot.y) == tuple(__CFG.get('goal', []))
__clean = (not __CFG.get('require_no_bumps', True)) or robot.bumps == 0
__success = bool(__reached and __clean)
__reason = None if __success else ('The robot did not reach the flag.' if not __reached else 'The robot bumped into a wall.')
__sys.stdout.write('\n##QUESTLINE##__NONCE__' + __json.dumps({
    'trace': robot.trace,
    'success': __reached and __clean,
    'reason': __reason,
    'bumps': robot.bumps,
    'position': [robot.x, robot.y],
    'facing': robot.facing,
}) + '\n')
PYTHON;

        return str_replace(['__ENCODED__', '__NONCE__', '__LEARNER_CODE__'], [$encoded, $nonce, $sourceCode], $template);
    }

    /**
     * Pull the harness payload out of stdout. Only the marker carrying this
     * run's nonce is trusted, so learner print() output cannot forge a trace.
     * The learner's own output is everything before the trusted marker line.
     *
     * @return array<string, mixed>|null
     */
    private function traceFrom(string $stdout, string $nonce, ?string &$userOutput): ?array
    {
        $marker = self::TRACE_MARKER.$nonce;
        $lines = explode("\n", str_replace("\r\n", "\n", $stdout));
        $markerIndex = null;

        foreach ($lines as $index => $line) {
            if (str_starts_with($line, $marker)) {
                $markerIndex = $index;
            }
        }

        if ($markerIndex === null) {
            $userOutput = rtrim(implode("\n", $lines), "\n");
            $userOutput = $userOutput === '' ? null : $userOutput;

            return null;
        }

        $userOutput = rtrim(implode("\n", array_slice($lines, 0, $markerIndex)), "\n");
        $userOutput = $userOutput === '' ? null : $userOutput;

        $decoded = json_decode(substr($lines[$markerIndex], strlen($marker)), true);

        return is_array($decoded) ? $decoded : null;
    }

    private function language(Lesson $lesson): string
    {
        return (string) ($lesson->chapter?->course?->language ?? 'python');
    }

    private function normalize(string $output): string
    {
        return rtrim(str_replace(["\r\n", "\r"], "\n", $output), "\n");
    }

    private function statusReason(string $status): string
    {
        return match ($status) {
            'time_limit' => 'Your code exceeded the execution time limit.',
            'memory_limit' => 'Your code exceeded the memory limit.',
            'output_limit' => 'Your output exceeded the allowed size.',
            'compile_error' => 'Your code could not be compiled.',
            'runtime_error' => 'Your code stopped with a runtime error.',
            default => 'The output did not match the expected result.',
        };
    }
}
