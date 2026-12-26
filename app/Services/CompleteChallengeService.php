<?php

namespace App\Services;

use App\Models\Challenge;
use App\Models\User;
use App\Models\UserChallengeProgress;
use Illuminate\Support\Facades\DB;

class CompleteChallengeService
{
    public function __construct(
        private readonly LevelProgressionService $levels,
        private readonly RecalculateCourseProgressService $courseProgress,
        private readonly AwardAchievementsService $achievements,
    ) {}

    public function complete(User $user, Challenge $challenge, int $score, bool $incrementAttempt = true): UserChallengeProgress
    {
        return DB::transaction(function () use ($user, $challenge, $score, $incrementAttempt): UserChallengeProgress {
            $progress = UserChallengeProgress::query()->firstOrCreate(
                ['user_id' => $user->getKey(), 'challenge_id' => $challenge->getKey()],
                ['status' => 'in_progress'],
            );
            $progress = UserChallengeProgress::query()
                ->whereKey($progress->getKey())
                ->lockForUpdate()
                ->firstOrFail();
            $wasCompleted = $progress->status === 'completed';

            if ($incrementAttempt) {
                $progress->attempts++;
            }
            $progress->best_score = max($progress->best_score ?? 0, min(100, max(0, $score)));

            if (! $wasCompleted) {
                $progress->status = 'completed';
                $progress->completed_at = now();

                $this->levels->award($user, $challenge->xp_reward);
            }

            $progress->save();

            if (! $wasCompleted) {
                $course = $challenge->lesson->chapter->course;
                $this->courseProgress->recalculate($user, $course);
                $this->achievements->evaluate($user);
            }

            return $progress;
        });
    }
}
