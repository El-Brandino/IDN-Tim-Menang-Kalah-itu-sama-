<?php

namespace Tests;

use App\Services\Judge0PublicationGate;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;

abstract class TestCase extends BaseTestCase
{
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
