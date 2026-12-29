<?php

namespace App\Services;

use App\Models\Lesson;
use App\Models\User;
use App\Models\UserCourseProgress;
use App\Models\UserLessonProgress;
use Illuminate\Support\Facades\DB;

class CompleteLessonService
{
    private const LESSON_XP_REWARD = 10;

    public function __construct(
        private readonly RecalculateCourseProgressService $courseProgress,
        private readonly LevelProgressionService $levels,
        private readonly AwardAchievementsService $achievements,
    ) {}

    /** @return array{course_progress: UserCourseProgress, xp_earned: int} */
    public function complete(User $user, Lesson $lesson): array
    {
        if ($this->hasUncompletedRequiredChallenges($user, $lesson)) {
            throw new ChallengeRequiredException('Complete the coding quest to finish this lesson.');
        }

        return DB::transaction(function () use ($user, $lesson): array {
            $lessonProgress = UserLessonProgress::query()->firstOrCreate(
                ['user_id' => $user->getKey(), 'lesson_id' => $lesson->getKey()],
                ['status' => 'in_progress'],
            );
            $lessonProgress = UserLessonProgress::query()
                ->whereKey($lessonProgress->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            $xpEarned = 0;
            if ($lessonProgress->status !== 'completed') {
                $updated = UserLessonProgress::query()
                    ->whereKey($lessonProgress->getKey())
                    ->where('status', '!=', 'completed')
                    ->update([
                        'status' => 'completed',
                        'completed_at' => now(),
                    ]);

                if ($updated === 1) {
                    $this->levels->award($user, self::LESSON_XP_REWARD);
                    $xpEarned = self::LESSON_XP_REWARD;
                }
            }

            $courseProgress = $this->courseProgress->recalculate($user, $lesson->chapter->course);
            $courseProgress->last_lesson_id = $lesson->getKey();
            $courseProgress->save();
            $this->achievements->evaluate($user);

            return ['course_progress' => $courseProgress, 'xp_earned' => $xpEarned];
        });
    }

    public function hasUncompletedRequiredChallenges(User $user, Lesson $lesson): bool
    {
        $challengeIds = $lesson->challenges()->where('is_published', true)->pluck('id');
        if ($challengeIds->isEmpty()) {
            return false;
        }

        $completedCount = $user->challengeProgress()
            ->where('status', 'completed')
            ->whereIn('challenge_id', $challengeIds)
            ->count();

        return $completedCount < $challengeIds->count();
    }

    public function markCompletedFromChallenge(User $user, Lesson $lesson): bool
    {
        if ($this->hasUncompletedRequiredChallenges($user, $lesson)) {
            return false;
        }

        $challengeIds = $lesson->challenges()->where('is_published', true)->pluck('id');
        if ($challengeIds->isEmpty()) {
            return false;
        }

        $lessonProgress = UserLessonProgress::query()->firstOrCreate(
            ['user_id' => $user->getKey(), 'lesson_id' => $lesson->getKey()],
            ['status' => 'in_progress'],
        );

        if ($lessonProgress->status === 'completed') {
            return false;
        }

        return UserLessonProgress::query()
            ->whereKey($lessonProgress->getKey())
            ->where('status', '!=', 'completed')
            ->update([
                'status' => 'completed',
                'completed_at' => now(),
            ]) === 1;
    }
}
