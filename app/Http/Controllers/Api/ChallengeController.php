<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\RunChallengeRequest;
use App\Http\Resources\ChallengeResource;
use App\Models\Challenge;
use App\Models\Lesson;
use App\Models\Submission;
use App\Models\User;
use App\Services\ChallengeRunnerService;
use App\Services\CompleteChallengeService;
use App\Services\Judge0HealthCheckService;
use App\Services\LearningPathService;
use App\Services\RecordChallengeAttemptService;
use App\Services\RunnerException;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ChallengeController extends Controller
{
    public function show(Request $request, int $challenge, Judge0HealthCheckService $health, LearningPathService $learningPath): ChallengeResource|JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $challenge = $this->publishedChallenge($challenge)
            ->with(['lesson.chapter.course', 'userProgress' => fn (Relation $progress) => $progress->whereBelongsTo($user)])
            ->firstOrFail();

        if (! $learningPath->isLessonUnlocked($user, $challenge->lesson)) {
            return response()->json(['message' => 'Complete the previous lesson to unlock this challenge.', 'error_code' => 'challenge_locked'], 403);
        }

        if (! config('judge0.enabled') || ! config('judge0.verified')) {
            return $this->runnerUnavailable('runner_unverified', 'The coding runner has not been verified yet.', retryable: false);
        }

        $healthResult = $health->check();
        if (! $healthResult['healthy']) {
            return $this->healthUnavailable($healthResult);
        }

        return new ChallengeResource($challenge);
    }

    public function run(
        RunChallengeRequest $request,
        int $challenge,
        ChallengeRunnerService $runner,
        RecordChallengeAttemptService $attempts,
        CompleteChallengeService $completion,
        LearningPathService $learningPath,
        Judge0HealthCheckService $health,
    ): JsonResponse {
        /** @var User $user */
        $user = $request->user();
        $challenge = $this->publishedChallenge($challenge)
            ->with(['testCases', 'lesson.chapter.course'])
            ->firstOrFail();

        if (! $learningPath->isLessonUnlocked($user, $challenge->lesson)) {
            return response()->json(['message' => 'Complete the previous lesson to unlock this challenge.', 'error_code' => 'challenge_locked'], 403);
        }

        if (! config('judge0.enabled') || ! config('judge0.verified')) {
            return $this->runnerUnavailable('runner_unverified', 'The coding runner has not been verified yet.', retryable: false);
        }

        $healthResult = $health->check();
        if (! $healthResult['healthy']) {
            return $this->healthUnavailable($healthResult);
        }

        $submission = Submission::query()->create([
            'user_id' => $user->getKey(),
            'challenge_id' => $challenge->getKey(),
            'source_code' => $request->string('source_code')->toString(),
            'execution_status' => 'processing',
            'total_tests' => $challenge->testCases->count(),
        ]);

        try {
            $result = $runner->run($challenge, $submission->source_code);
        } catch (RunnerException $exception) {
            $submission->forceFill([
                'execution_status' => $exception->executionStatus,
                'error_message' => $exception->getMessage(),
            ])->save();
            $progress = $challenge->userProgress()->whereBelongsTo($user)->first();

            return response()->json([
                'message' => $exception->getMessage(),
                'error_code' => $exception->errorCode,
                'retryable' => $exception->retryable,
                'submission_id' => $submission->id,
                'execution_status' => $exception->executionStatus,
                'passed_tests' => 0,
                'total_tests' => $submission->total_tests,
                'output' => null,
                'error_message' => $exception->getMessage(),
                'challenge_completed' => $progress?->status === 'completed',
                'xp_earned' => 0,
                'attempts' => $progress?->attempts ?? 0,
                'best_score' => $progress?->best_score ?? 0,
            ], $exception->httpStatus);
        }

        $submission->forceFill([
            'execution_status' => $result['status'],
            'score' => $result['score'],
            'passed_tests' => $result['passed_tests'],
            'total_tests' => $result['total_tests'],
            'output' => $result['output'],
            'error_message' => $result['error_message'],
            'execution_time' => $result['execution_time'],
        ])->save();
        $progress = $attempts->record($user, $challenge, $result['score']);
        $xpEarned = 0;

        if ($result['status'] === 'accepted') {
            $outcome = $completion->completeWithOutcome($user, $challenge, $result['score'], incrementAttempt: false);
            $progress = $outcome['progress'];
            $xpEarned = $outcome['xp_earned'];
        }

        $course = $challenge->lesson->chapter->course;
        $savedCourseProgress = $result['status'] === 'accepted'
            ? $user->courseProgress()->where('course_id', $course->getKey())->value('progress_percentage')
            : null;

        return response()->json([
            'submission_id' => $submission->id,
            'execution_status' => $result['status'],
            'passed_tests' => $result['passed_tests'],
            'total_tests' => $result['total_tests'],
            'output' => $result['output'],
            'error_message' => $result['error_message'],
            'challenge_completed' => $progress->status === 'completed',
            'xp_earned' => $xpEarned,
            'attempts' => $progress->attempts,
            'best_score' => $progress->best_score ?? 0,
            'course_progress' => $savedCourseProgress,
            'course' => [
                'id' => $course->id,
                'title' => $course->title,
            ],
            'next_lesson' => $this->nextLessonPayload($user, $challenge, $learningPath),
        ]);
    }

    /** @return array{id: int, title: string}|null */
    private function nextLessonPayload(User $user, Challenge $challenge, LearningPathService $learningPath): ?array
    {
        $lesson = $challenge->lesson;
        $lessonCompleted = $user->lessonProgress()
            ->where('lesson_id', $lesson->getKey())
            ->where('status', 'completed')
            ->exists();

        if (! $lessonCompleted) {
            return null;
        }

        $ordered = $learningPath->orderedLessons($lesson->chapter->course)->values();
        $index = $ordered->search(fn (Lesson $candidate): bool => $candidate->is($lesson));
        $next = $index !== false ? $ordered->get($index + 1) : null;

        if ($next === null || ! $learningPath->isLessonUnlocked($user, $next)) {
            return null;
        }

        return ['id' => $next->getKey(), 'title' => $next->title];
    }

    private function publishedChallenge(int $challenge): Builder
    {
        return Challenge::query()
            ->whereKey($challenge)
            ->where('is_published', true)
            ->whereHas('lesson', fn ($query) => $query
                ->where('is_published', true)
                ->whereHas('chapter', fn ($chapter) => $chapter
                    ->where('is_published', true)
                    ->whereHas('course', fn ($course) => $course->where('is_published', true)->whereNull('archived_at'))));
    }

    private function runnerUnavailable(string $code, string $message, bool $retryable = true): JsonResponse
    {
        return response()->json([
            'message' => $message,
            'error_code' => $code,
            'retryable' => $retryable,
            'execution_status' => 'runner_unavailable',
        ], 503);
    }

    /** @param array{healthy: bool, status: string, message: string} $health */
    private function healthUnavailable(array $health): JsonResponse
    {
        $code = match ($health['status']) {
            'authentication_failure' => 'runner_authentication_failure',
            'timeout' => 'runner_timeout',
            'connection_failure' => 'runner_connection_failure',
            'unexpected_response' => 'runner_protocol_error',
            default => 'runner_provider_error',
        };

        return $this->runnerUnavailable($code, $health['message']);
    }
}
