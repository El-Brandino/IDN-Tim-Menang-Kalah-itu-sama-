<?php

use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->statefulApi();

        // Railway terminates TLS at its edge, so the forwarded headers carry the real scheme and client.
        $middleware->trustProxies(at: '*');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api', 'api/*') || $request->expectsJson(),
        );

        $exceptions->render(function (NotFoundHttpException $exception, Request $request) {
            if (! $request->is('api', 'api/*') && ! $request->expectsJson()) {
                return null;
            }

            $message = 'The requested resource was not found.';
            $previous = $exception->getPrevious();

            if ($previous instanceof ModelNotFoundException) {
                $labels = [
                    'Course' => 'Course not found.',
                    'Lesson' => 'Lesson not found.',
                    'Chapter' => 'Chapter not found.',
                    'Challenge' => 'Quest not found.',
                    'Submission' => 'Submission not found.',
                ];
                $model = class_basename((string) $previous->getModel());
                $message = $labels[$model] ?? $message;
            }

            return response()->json([
                'message' => $message,
                'error_code' => 'not_found',
            ], 404);
        });
    })->create();
