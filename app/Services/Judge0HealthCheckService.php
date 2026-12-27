<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

class Judge0HealthCheckService
{
    private const CACHE_TTL_SECONDS = 30;

    /** @return array{healthy: bool, status: string, message: string} */
    public function check(bool $fresh = false): array
    {
        if (! config('judge0.enabled')) {
            return $this->unhealthy('disabled', 'Code execution is disabled.');
        }

        $cacheKey = 'judge0.health.'.sha1((string) config('judge0.url').'|'.(string) config('judge0.python_language_id'));

        if ($fresh) {
            $result = $this->probe();
            Cache::put($cacheKey, $result, now()->addSeconds(self::CACHE_TTL_SECONDS));

            return $result;
        }

        return Cache::remember(
            $cacheKey,
            now()->addSeconds(self::CACHE_TTL_SECONDS),
            fn (): array => $this->probe(),
        );
    }

    /** @return array{healthy: bool, status: string, message: string} */
    private function probe(): array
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

        try {
            $response = Http::acceptJson()
                ->withHeaders($headers)
                ->connectTimeout(2)
                ->timeout(4)
                ->get(rtrim((string) config('judge0.url'), '/').'/languages/'.config('judge0.python_language_id'));

            if ($response->status() === 401 || $response->status() === 403) {
                return $this->unhealthy('authentication_failure', 'Runner credentials were rejected.');
            }

            if ($response->serverError() || $response->status() === 429) {
                return $this->unhealthy('provider_error', 'The code execution provider is temporarily unavailable.');
            }

            if (! $response->successful()) {
                return $this->unhealthy('provider_error', 'The code execution provider could not verify the Python runtime.');
            }

            $language = $response->json();
            if (! is_array($language) || (int) ($language['id'] ?? 0) !== (int) config('judge0.python_language_id')) {
                return $this->unhealthy('unexpected_response', 'The code execution provider returned an unexpected response.');
            }

            return ['healthy' => true, 'status' => 'healthy', 'message' => 'The Python runtime endpoint is reachable.'];
        } catch (ConnectionException $exception) {
            $isTimeout = str_contains(strtolower($exception->getMessage()), 'timed out');

            return $isTimeout
                ? $this->unhealthy('timeout', 'The code execution provider timed out.')
                : $this->unhealthy('connection_failure', 'The code execution provider could not be reached.');
        }
    }

    /** @return array{healthy: false, status: string, message: string} */
    private function unhealthy(string $status, string $message): array
    {
        return ['healthy' => false, 'status' => $status, 'message' => $message];
    }
}
