<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\Judge0HealthCheckService;
use Illuminate\Http\JsonResponse;

class RunnerHealthController extends Controller
{
    public function show(Judge0HealthCheckService $health): JsonResponse
    {
        $result = $health->check(fresh: true);
        $retryable = in_array($result['status'], ['timeout', 'connection_failure', 'provider_error'], true);

        return response()->json([
            ...$result,
            'error_code' => $result['healthy'] ? null : 'runner_'.$result['status'],
            'retryable' => $retryable,
        ], $result['healthy'] ? 200 : 503);
    }
}
