<?php

namespace App\Services;

use App\Models\Achievement;
use App\Models\User;
use App\Models\UserAchievement;
use Illuminate\Support\Facades\DB;

class AwardAchievementsService
{
    public function evaluate(User $user): void
    {
        DB::transaction(function () use ($user): void {
            $counts = [
                'lessons_completed' => $user->lessonProgress()->where('status', 'completed')->count(),
                'challenges_completed' => $user->challengeProgress()->where('status', 'completed')->count(),
                'courses_completed' => $user->courseProgress()->where('status', 'completed')->count(),
            ];

            foreach (Achievement::query()->get() as $achievement) {
                if (($counts[$achievement->criteria] ?? 0) < $achievement->threshold) {
                    continue;
                }

                UserAchievement::query()->firstOrCreate(
                    ['user_id' => $user->getKey(), 'achievement_id' => $achievement->getKey()],
                    ['earned_at' => now()],
                );
            }
        });
    }
}
