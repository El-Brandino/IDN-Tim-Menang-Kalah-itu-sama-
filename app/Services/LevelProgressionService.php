<?php

namespace App\Services;

use App\Models\User;

class LevelProgressionService
{
    public function award(User $user, int $xp): int
    {
        if ($xp < 1) {
            return (int) $user->xp;
        }

        $lockedUser = User::query()->whereKey($user->getKey())->lockForUpdate()->firstOrFail();
        $totalXp = (int) $lockedUser->xp + $xp;
        $lockedUser->forceFill([
            'xp' => $totalXp,
            'level' => $this->levelFor($totalXp),
        ])->save();
        $user->forceFill([
            'xp' => $totalXp,
            'level' => $this->levelFor($totalXp),
        ]);

        return $totalXp;
    }

    /** @return array{level: int, xp: int, xp_in_level: int, xp_to_next_level: int, level_progress_percentage: int} */
    public function summary(?int $xp): array
    {
        $totalXp = max(0, $xp ?? 0);
        $xpInLevel = $totalXp % 100;

        return [
            'level' => $this->levelFor($totalXp),
            'xp' => $totalXp,
            'xp_in_level' => $xpInLevel,
            'xp_to_next_level' => 100 - $xpInLevel,
            'level_progress_percentage' => $xpInLevel,
        ];
    }

    private function levelFor(int $xp): int
    {
        return intdiv(max(0, $xp), 100) + 1;
    }
}
