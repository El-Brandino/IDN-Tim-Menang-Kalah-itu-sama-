<?php

namespace App\Services;

use App\Models\Challenge;
use App\Models\User;
use App\Models\UserChallengeProgress;
use Illuminate\Support\Facades\DB;

class CompleteChallengeService
{
    public function __construct(
        private readonly RecalculateCourseProgressService $courseProgress,
        private readonly AwardAchievementsService $achievements,
    ) {}

    public function complete(User $user, Challenge $challenge, int $score, bool $incrementAttempt = true): UserChallengeProgress
    {
        return $this->completeWithOutcome($user, $challenge, $score, $incrementAttempt)['progress'];
    }

    /**
     * Quests save progress and achievements but never grant experience: lessons
     * are the only XP source, so replaying a quest cannot farm levels.
     *
     * @return array{progress: UserChallengeProgress, xp_earned: int, completed_now: bool}
     */
    public function completeWithOutcome(User $user, Challenge $challenge, int $score, bool $incrementAttempt = true): array
    {
        return DB::transaction(function () use ($user, $challenge, $score, $incrementAttempt): array {
            $progress = UserChallengeProgress::query()->firstOrCreate(
                ['user_id' => $user->getKey(), 'challenge_id' => $challenge->getKey()],
                ['status' => 'in_progress'],
            );
            $progress = UserChallengeProgress::query()
                ->whereKey($progress->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            if ($incrementAttempt) {
                $progress->attempts++;
            }
            $progress->best_score = max($progress->best_score ?? 0, min(100, max(0, $score)));
            $progress->save();

            $completedNow = false;

            if ($progress->status !== 'completed') {
                $updated = UserChallengeProgress::query()
                    ->whereKey($progress->getKey())
                    ->where('status', '!=', 'completed')
                    ->update([
                        'status' => 'completed',
                        'completed_at' => now(),
                    ]);

                if ($updated === 1) {
                    $completedNow = true;
                }

                $progress->refresh();
            }

            if ($completedNow) {
                $lesson = $challenge->lesson()->with('chapter.course')->firstOrFail();
                $course = $lesson->chapter->course;
                $courseProgress = $this->courseProgress->recalculate($user, $course);
                $courseProgress->last_lesson_id = $lesson->getKey();
                $courseProgress->save();
                $this->achievements->evaluate($user);
            }

            return [
                'progress' => $progress,
                'xp_earned' => 0,
                'completed_now' => $completedNow,
            ];
        });
    }
}
