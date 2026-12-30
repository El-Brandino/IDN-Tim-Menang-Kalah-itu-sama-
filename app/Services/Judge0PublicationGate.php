<?php

namespace App\Services;

/**
 * Decides whether seeded challenges may be published.
 *
 * Publication requires the runner to be enabled and operator-verified, a fresh
 * health check, and a real Python submission that produces the expected output.
 */
class Judge0PublicationGate
{
    public const PROBE_SOURCE = "print('questline-probe-ok')";

    public const PROBE_EXPECTED_OUTPUT = 'questline-probe-ok';

    public function __construct(
        private readonly Judge0HealthCheckService $health,
        private readonly ChallengeRunnerService $runner,
    ) {}

    public function ready(): bool
    {
        return $this->assess()['ready'];
    }

    /** @return array{ready: bool, status: string, message: string} */
    public function assess(): array
    {
        if (! config('judge0.enabled')) {
            return $this->blocked('disabled', 'Code execution is disabled.');
        }

        if (! config('judge0.verified')) {
            return $this->blocked('unverified', 'The coding runner has not been verified yet.');
        }

        $health = $this->health->check(fresh: true);
        if (! $health['healthy']) {
            return $this->blocked($health['status'], $health['message']);
        }

        try {
            $result = $this->runner->runOnce(self::PROBE_SOURCE, 'python');
        } catch (RunnerException $exception) {
            return $this->blocked($exception->errorCode, $exception->getMessage());
        }

        $output = rtrim(str_replace(["\r\n", "\r"], "\n", $result['stdout']), "\n");

        if ($result['status'] !== 'accepted' || $output !== self::PROBE_EXPECTED_OUTPUT) {
            return $this->blocked('probe_failed', 'Live Python execution did not produce the expected output.');
        }

        return [
            'ready' => true,
            'status' => 'verified',
            'message' => 'Live Python execution succeeded.',
        ];
    }

    /** @return array{ready: false, status: string, message: string} */
    private function blocked(string $status, string $message): array
    {
        return ['ready' => false, 'status' => $status, 'message' => $message];
    }
}
