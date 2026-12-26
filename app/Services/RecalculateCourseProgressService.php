<?php

namespace App\Services;

use App\Models\Course;
use App\Models\User;
use App\Models\UserCourseProgress;

class RecalculateCourseProgressService
{
    public function recalculate(User $user, Course $course): UserCourseProgress
    {
        $lessonIds = $course->lessons()->where('lessons.is_published', true)->pluck('lessons.id');
        $challengeIds = $course->lessons()
            ->join('challenges', 'challenges.lesson_id', '=', 'lessons.id')
            ->where('lessons.is_published', true)
            ->where('challenges.is_published', true)
            ->pluck('challenges.id');

        $totalTasks = $lessonIds->count() + $challengeIds->count();
        $completedTasks = $user->lessonProgress()->where('status', 'completed')->whereIn('lesson_id', $lessonIds)->count()
            + $user->challengeProgress()->where('status', 'completed')->whereIn('challenge_id', $challengeIds)->count();
        $percentage = $totalTasks === 0 ? 0 : (int) floor(($completedTasks / $totalTasks) * 100);
        $isComplete = $totalTasks > 0 && $completedTasks === $totalTasks;
        $courseProgress = $user->courseProgress()->firstOrNew(['course_id' => $course->getKey()]);
        $courseProgress->forceFill([
            'status' => $isComplete ? 'completed' : 'in_progress',
            'progress_percentage' => $percentage,
            'completed_at' => $isComplete ? ($courseProgress->completed_at ?? now()) : null,
        ])->save();

        return $courseProgress;
    }
}
