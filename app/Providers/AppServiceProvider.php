<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        RateLimiter::for('lesson-completions', function (Request $request): Limit {
            return Limit::perMinute((int) config('lesson_completion.per_minute'))
                ->by($request->user()?->getAuthIdentifier() ?? $request->ip())
                ->response(fn (Request $throttledRequest, array $headers) => response()->json([
                    'message' => 'You are completing lessons too quickly. Wait a moment and try again.',
                    'error_code' => 'too_many_attempts',
                ], 429, $headers));
        });
    }
}
