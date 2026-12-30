<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Learning\CompleteLessonRequest;
use App\Http\Requests\RunLessonRequest;
use App\Http\Resources\CourseProgressResource;
use App\Http\Resources\LessonResource;
use App\Models\Lesson;
use App\Models\User;
use App\Services\ChallengeRequiredException;
use App\Services\CompleteLessonService;
use App\Services\Judge0HealthCheckService;
use App\Services\LearningPathService;
use App\Services\LessonCompletionAttestation;
use App\Services\LessonSandboxService;
use App\Services\RunnerException;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LessonController extends Controller
{
    public function show(Request $request, int $lesson, LearningPathService $learningPath, LessonCompletionAttestation $attestation): LessonResource|JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $lesson = Lesson::query()
            ->where('is_published', true)
            ->with([
                'chapter.course',
                'challenges' => fn (Relation $challenges) => $challenges->where('is_published', true)->orderBy('id')->select(['id', 'lesson_id', 'title'])->with(['userProgress' => fn (Relation $progress) => $progress->whereBelongsTo($user)]),
                'userProgress' => fn (Relation $progress) => $progress->whereBelongsTo($user),
            ])
            ->whereHas('chapter', fn (Builder $chapter) => $chapter
                ->where('is_published', true)
                ->whereHas('course', fn (Builder $course) => $course->where('is_published', true)->whereNull('archived_at')))
            ->findOrFail($lesson);

        if (! $learningPath->isLessonUnlocked($user, $lesson)) {
            return response()->json(['message' => 'Complete the previous lesson to unlock this one.', 'error_code' => 'lesson_locked'], 403);
        }

        $learningPath->recordLastLesson($user, $lesson);
        $this->attachNavigation($lesson, $learningPath);

        return (new LessonResource($lesson))->additional([
            'completion_token' => $attestation->issue($user, $lesson),
        ]);
    }

    public function complete(
        CompleteLessonRequest $request,
        int $lesson,
        CompleteLessonService $completion,
        LearningPathService $learningPath,
        LessonCompletionAttestation $attestation,
    ): JsonResponse {
        $lesson = $this->publishedLesson($lesson);
        /** @var User $user */
        $user = $request->user();
        if (! $learningPath->isLessonUnlocked($user, $lesson)) {
            return response()->json(['message' => 'Complete the previous lesson to unlock this one.', 'error_code' => 'lesson_locked'], 403);
        }

        if (! $attestation->validate($user, $lesson, $request->input('completion_token'))) {
            return response()->json([
                'message' => 'Reload the lesson and run your code again.',
                'error_code' => 'completion_token_invalid',
            ], 403);
        }

        if ($this->requiresVerifiedRun()) {
            return response()->json([
                'message' => 'Run your code in the sandbox to complete this lesson.',
                'error_code' => 'verified_run_required',
            ], 403);
        }

        try {
            $result = $completion->complete($user, $lesson);
        } catch (ChallengeRequiredException $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
                'error_code' => 'challenge_required',
            ], 422);
        }

        $lesson->load([
            'userProgress' => fn (Relation $progress) => $progress->whereBelongsTo($user),
            'challenges' => fn (Relation $challenges) => $challenges->where('is_published', true)->orderBy('id')->select(['id', 'lesson_id', 'title'])->with(['userProgress' => fn (Relation $progress) => $progress->whereBelongsTo($user)]),
        ]);
        $result['course_progress']->load('course');
        $this->attachNavigation($lesson, $learningPath);

        return response()->json([
            'lesson' => (new LessonResource($lesson))->resolve($request),
            'course_progress' => (new CourseProgressResource($result['course_progress']))->resolve($request),
            'xp_earned' => $result['xp_earned'],
        ]);
    }

    public function run(
        RunLessonRequest $request,
        int $lesson,
        LessonSandboxService $sandbox,
        CompleteLessonService $completion,
        LearningPathService $learningPath,
        Judge0HealthCheckService $health,
    ): JsonResponse {
        /** @var User $user */
        $user = $request->user();
        $lesson = $this->publishedLesson($lesson);

        if (! $learningPath->isLessonUnlocked($user, $lesson)) {
            return response()->json(['message' => 'Complete the previous lesson to unlock this one.', 'error_code' => 'lesson_locked'], 403);
        }

        if (! config('judge0.enabled') || ! config('judge0.verified')) {
            return $this->runnerUnavailable('runner_unverified', 'The coding runner has not been verified yet.', retryable: false);
        }

        $healthResult = $health->check();
        if (! $healthResult['healthy']) {
            return $this->healthUnavailable($healthResult);
        }

        try {
            $result = $sandbox->run($lesson, $request->string('source_code')->toString());
        } catch (RunnerException $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
                'error_code' => $exception->errorCode,
                'retryable' => $exception->retryable,
                'execution_status' => $exception->executionStatus,
                'success' => false,
                'xp_earned' => 0,
            ], $exception->httpStatus);
        }

        $xpEarned = 0;
        $lessonCompleted = false;
        $courseProgress = null;

        if ($result['success']) {
            try {
                $outcome = $completion->complete($user, $lesson);
                $xpEarned = (int) $outcome['xp_earned'];
                $lessonCompleted = true;
                $courseProgress = $user->courseProgress()->where('course_id', $lesson->chapter->course->getKey())->value('progress_percentage');
            } catch (ChallengeRequiredException) {
                $lessonCompleted = false;
            }
        }

        $lesson->load([
            'userProgress' => fn (Relation $progress) => $progress->whereBelongsTo($user),
            'challenges' => fn (Relation $challenges) => $challenges->where('is_published', true)->orderBy('id')->select(['id', 'lesson_id', 'title'])->with(['userProgress' => fn (Relation $progress) => $progress->whereBelongsTo($user)]),
        ]);
        $this->attachNavigation($lesson, $learningPath);

        return response()->json([
            'mode' => $result['mode'],
            'success' => $result['success'],
            'execution_status' => $result['status'],
            'stdout' => $result['stdout'],
            'stderr' => $result['stderr'],
            'trace' => $result['trace'],
            'reason' => $result['reason'],
            'execution_time' => $result['execution_time'],
            'lesson_completed' => $lessonCompleted,
            'xp_earned' => $xpEarned,
            'course_progress' => $courseProgress,
            'next_lesson_id' => $lessonCompleted ? $lesson->getAttribute('next_lesson_id') : null,
            'next_lesson_unlocked' => (bool) $lesson->getAttribute('next_lesson_unlocked'),
        ]);
    }

    /**
     * While the browser verifies lesson output, completions carry only a signed
     * attestation. Once a server runner is configured the browser claim stops
     * being trusted and POST /run becomes the only way to complete a lesson.
     */
    private function requiresVerifiedRun(): bool
    {
        return (bool) config('lesson_completion.require_verified_run');
    }

    private function runnerUnavailable(string $code, string $message, bool $retryable = true): JsonResponse
    {
        return response()->json([
            'message' => $message,
            'error_code' => $code,
            'retryable' => $retryable,
            'execution_status' => 'runner_unavailable',
            'success' => false,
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

    private function publishedLesson(int $lesson): Lesson
    {
        return Lesson::query()
            ->where('is_published', true)
            ->whereHas('chapter', fn (Builder $chapter) => $chapter
                ->where('is_published', true)
                ->whereHas('course', fn (Builder $course) => $course->where('is_published', true)->whereNull('archived_at')))
            ->with('chapter.course')
            ->findOrFail($lesson);
    }

    private function attachNavigation(Lesson $lesson, LearningPathService $learningPath): void
    {
        $lessons = $learningPath->orderedLessons($lesson->chapter->course)->values();
        $index = $lessons->search(fn (Lesson $candidate): bool => $candidate->is($lesson));
        $isCompleted = $lesson->userProgress->contains('status', 'completed');

        $lesson->setAttribute('previous_lesson_id', $index !== false && $index > 0 ? $lessons->get($index - 1)->getKey() : null);
        $lesson->setAttribute('next_lesson_id', $index !== false ? $lessons->get($index + 1)?->getKey() : null);
        $next = $index !== false ? $lessons->get($index + 1) : null;
        $lesson->setAttribute('next_lesson_unlocked', $next !== null && $isCompleted);
    }
}
