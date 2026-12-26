<?php

namespace App\Services;

use App\Models\Challenge;
use App\Models\User;
use App\Models\UserChallengeProgress;
use Illuminate\Support\Facades\DB;

class RecordChallengeAttemptService
{
    public function record(User $user, Challenge $challenge, int $score): UserChallengeProgress
    {
        return DB::transaction(function () use ($user, $challenge, $score): UserChallengeProgress {
            $progress = UserChallengeProgress::query()->firstOrCreate(
                ['user_id' => $user->getKey(), 'challenge_id' => $challenge->getKey()],
                ['status' => 'in_progress'],
            );
            $progress = UserChallengeProgress::query()->whereKey($progress->getKey())->lockForUpdate()->firstOrFail();
            $progress->attempts++;
            $progress->best_score = max($progress->best_score ?? 0, min(100, max(0, $score)));
            $progress->save();

            return $progress;
        });
    }
}
