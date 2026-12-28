<?php

namespace App\Services;

use App\Models\Challenge;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;

class ChallengeRunnerService
{
    /**
     * @return array{passed_tests: int, total_tests: int, score: int, output: ?string, error_message: ?string, execution_time: ?int, status: string}
     */
    public function run(Challenge $challenge, string $sourceCode): array
    {
        if (! config('judge0.enabled')) {
            throw new RunnerException('runner_disabled', 'Code execution is temporarily unavailable.', 'runner_unavailable');
        }

        $languageId = $this->languageId((string) $challenge->language);
        $testCases = $challenge->testCases()->get();
        if ($testCases->isEmpty()) {
            throw new RunnerException('challenge_not_configured', 'This challenge is not configured for execution.', 'runner_protocol_error', 422, false);
        }

        $passed = 0;
        $totalTime = 0;
        $visibleOutput = null;
        $failureMessage = null;
        $executionStatus = 'wrong_answer';
        $deadline = microtime(true) + (int) config('judge0.total_execution_timeout');

        foreach ($testCases as $testCase) {
            $result = $this->execute($sourceCode, $languageId, $testCase->input_data, $deadline);
            $time = $result['time'] ?? null;
            $totalTime += is_numeric($time) ? (int) round(((float) $time) * 1000) : 0;
            $statusId = (int) data_get($result, 'status.id', 0);

            if ($statusId !== 3) {
                $executionStatus = $this->executionStatus($statusId, $result);
                $failureMessage = match ($executionStatus) {
                    'time_limit' => 'Your code exceeded the execution time limit.',
                    'memory_limit' => 'Your code exceeded the memory limit.',
                    'output_limit' => 'Your output exceeded the allowed size.',
                    'compile_error' => 'Your code could not be compiled.',
                    'wrong_answer' => 'The output did not match the expected result.',
                    'runtime_error' => 'Your code stopped with a runtime error.',
                    default => throw new RunnerException('runner_unexpected_response', 'The code execution provider returned an unexpected result.', 'runner_protocol_error', 502),
                };
                break;
            }

            if (! array_key_exists('stdout', $result) || ! is_string($result['stdout'])) {
                throw new RunnerException('runner_unexpected_response', 'The code execution provider returned an unexpected result.', 'runner_protocol_error', 502);
            }

            $actualOutput = $this->normalizeOutput($result['stdout']);
            if (strlen($actualOutput) > (int) config('judge0.max_output_chars')) {
                $executionStatus = 'output_limit';
                $failureMessage = 'Your output exceeded the allowed size.';

                break;
            }

            $expectedOutput = $this->normalizeOutput((string) $testCase->expected_output);

            if (! $testCase->is_hidden && $visibleOutput === null) {
                $visibleOutput = $this->limitedText($actualOutput);
            }

            if ($actualOutput !== $expectedOutput) {
                $failureMessage = $testCase->is_hidden
                    ? 'A hidden test did not pass.'
                    : 'The output did not match the expected result.';
                break;
            }

            $passed++;
        }

        if ($passed === $testCases->count()) {
            $executionStatus = 'accepted';
            $failureMessage = null;
        }

        return [
            'passed_tests' => $passed,
            'total_tests' => $testCases->count(),
            'score' => (int) floor(($passed / $testCases->count()) * 100),
            'output' => $visibleOutput,
            'error_message' => $failureMessage,
            'execution_time' => $totalTime,
            'status' => $executionStatus,
        ];
    }

    /**
     * Execute one source file once and report the raw outcome.
     *
     * @return array{status: string, stdout: string, stderr: ?string, execution_time: ?int}
     */
    public function runOnce(string $sourceCode, string $language, ?string $stdin = null): array
    {
        if (! config('judge0.enabled')) {
            throw new RunnerException('runner_disabled', 'Code execution is temporarily unavailable.', 'runner_unavailable');
        }

        $languageId = $this->languageId($language);
        $deadline = microtime(true) + (int) config('judge0.total_execution_timeout');
        $result = $this->execute($sourceCode, $languageId, $stdin, $deadline);
        $statusId = (int) data_get($result, 'status.id', 0);

        return [
            'status' => $statusId === 3 ? 'accepted' : $this->executionStatus($statusId, $result),
            'stdout' => is_string($result['stdout'] ?? null) ? $result['stdout'] : '',
            'stderr' => is_string($result['stderr'] ?? null) ? $result['stderr'] : null,
            'execution_time' => is_numeric($result['time'] ?? null) ? (int) round(((float) $result['time']) * 1000) : null,
        ];
    }

    private function languageId(string $language): int
    {
        $languageId = config('judge0.languages.'.$language);

        if (! is_numeric($languageId) || (int) $languageId <= 0) {
            throw new RunnerException('challenge_language_unsupported', 'This challenge language is not supported by the runner.', 'runner_protocol_error', 422, false);
        }

        return (int) $languageId;
    }

    /** @return array<string, mixed> */
    private function execute(string $sourceCode, int $languageId, ?string $input, float $deadline): array
    {
        $baseUrl = rtrim((string) config('judge0.url'), '/');

        try {
            $remaining = $this->remainingSeconds($deadline);
            $submission = $this->request(timeout: min((int) config('judge0.submission_timeout'), $remaining))
                ->post($baseUrl.'/submissions?base64_encoded=false&wait=false', [
                    'source_code' => $sourceCode,
                    'language_id' => $languageId,
                    'stdin' => $input,
                    'cpu_time_limit' => config('judge0.cpu_time_limit'),
                    'cpu_extra_time' => 0.5,
                    'wall_time_limit' => config('judge0.wall_time_limit'),
                    'memory_limit' => config('judge0.memory_limit'),
                    'max_file_size' => config('judge0.max_file_size'),
                    'enable_network' => false,
                    'number_of_runs' => 1,
                ]);

            $this->assertProviderResponse($submission, 'submission');
            $token = $submission->json('token');
            if (! is_string($token) || $token === '') {
                throw new RunnerException('runner_token_missing', 'The code execution provider did not accept the submission.', 'runner_protocol_error', 502);
            }

            for ($attempt = 0; $attempt < $this->pollAttempts(); $attempt++) {
                $remaining = $this->remainingSeconds($deadline);
                usleep(min((int) config('judge0.poll_interval_microseconds'), $remaining * 1000000));
                $remaining = $this->remainingSeconds($deadline);
                $response = $this->request(timeout: min((int) config('judge0.poll_timeout'), $remaining))
                    ->get($baseUrl.'/submissions/'.$token.'?base64_encoded=false');

                $this->assertProviderResponse($response, 'poll');
                $result = $response->json();
                $statusId = data_get($result, 'status.id');
                if (! is_array($result) || ! is_numeric($statusId)) {
                    throw new RunnerException('runner_unexpected_response', 'The code execution provider returned an unexpected result.', 'runner_protocol_error', 502);
                }

                if ((int) $statusId >= 3) {
                    if ((int) $statusId === 13) {
                        throw new RunnerException('runner_provider_error', 'The code execution provider could not complete the submission.');
                    }

                    return $result;
                }

                if (! in_array((int) $statusId, [1, 2], true)) {
                    throw new RunnerException('runner_unexpected_response', 'The code execution provider returned an unexpected status.', 'runner_protocol_error', 502);
                }
            }
        } catch (ConnectionException $exception) {
            if (str_contains(strtolower($exception->getMessage()), 'timed out')) {
                throw new RunnerException('runner_timeout', 'The code execution provider timed out.', 'runner_timeout', 504);
            }

            throw new RunnerException('runner_connection_failure', 'The code execution provider could not be reached.', 'runner_unavailable');
        }

        throw new RunnerException('runner_poll_timeout', 'The code execution provider did not finish in time.', 'runner_timeout', 504);
    }

    private function pollAttempts(): int
    {
        $configured = max(1, (int) config('judge0.poll_attempts'));
        $interval = max(0, (int) config('judge0.poll_interval_microseconds'));
        $windowAttempts = $interval > 0
            ? (int) ceil(((int) config('judge0.total_execution_timeout') * 1_000_000) / $interval) + 2
            : 1;

        return max($configured, $windowAttempts);
    }

    private function assertProviderResponse(Response $response, string $phase): void
    {
        if ($response->status() === 401 || $response->status() === 403) {
            throw new RunnerException('runner_authentication_failure', 'Runner credentials were rejected.', 'runner_authentication_failure', 503, false);
        }

        if ($response->serverError() || $response->status() === 429) {
            throw new RunnerException('runner_provider_error', 'The code execution provider is temporarily unavailable.', 'runner_provider_error');
        }

        if (! $response->successful()) {
            $code = $phase === 'submission' ? 'runner_submission_failure' : 'runner_poll_failure';
            throw new RunnerException($code, 'The code execution provider could not process the request.', 'runner_provider_error', 502);
        }
    }

    private function request(int $timeout): PendingRequest
    {
        $headers = [];
        if (config('judge0.api_key')) {
            $headers['X-Auth-Token'] = config('judge0.api_key');
        }
        if (config('judge0.api_host')) {
            $headers['X-RapidAPI-Host'] = config('judge0.api_host');
        }
        if (config('judge0.rapidapi_key')) {
            $headers['X-RapidAPI-Key'] = config('judge0.rapidapi_key');
        }

        return Http::acceptJson()->asJson()->withHeaders($headers)
            ->connectTimeout((int) config('judge0.connect_timeout'))
            ->timeout($timeout);
    }

    private function normalizeOutput(string $output): string
    {
        return rtrim(str_replace(["\r\n", "\r"], "\n", $output), "\n");
    }

    private function limitedText(string $text): ?string
    {
        return $text === '' ? null : mb_substr($text, 0, (int) config('judge0.max_output_chars'));
    }

    private function remainingSeconds(float $deadline): int
    {
        $remaining = (int) ceil($deadline - microtime(true));
        if ($remaining < 1) {
            throw new RunnerException('runner_poll_timeout', 'The code execution provider did not finish in time.', 'runner_timeout', 504);
        }

        return $remaining;
    }

    /** @param array<string, mixed> $result */
    private function executionStatus(int $statusId, array $result): string
    {
        if ($statusId === 5) {
            return 'time_limit';
        }
        if ($statusId === 6) {
            return 'compile_error';
        }
        if ($statusId === 4) {
            return 'wrong_answer';
        }
        if (in_array($statusId, [7, 8, 9, 10, 11, 12, 14], true)) {
            if ($statusId === 8) {
                return 'output_limit';
            }
            if ((int) ($result['memory'] ?? 0) >= (int) config('judge0.memory_limit')) {
                return 'memory_limit';
            }

            return 'runtime_error';
        }

        throw new RunnerException('runner_unexpected_response', 'The code execution provider returned an unexpected result.', 'runner_protocol_error', 502);
    }
}
