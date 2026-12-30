<?php

namespace App\Services;

use App\Models\Course;
use App\Models\User;
use App\Models\UserCourseProgress;

class RecalculateCourseProgressService
{
    public function recalculate(User $user, Course $course): UserCourseProgress
    {
        $lessonIds = $course->lessons()
            ->join('chapters as progress_chapters', 'progress_chapters.id', '=', 'lessons.chapter_id')
            ->where('progress_chapters.course_id', $course->getKey())
            ->where('progress_chapters.is_published', true)
            ->where('lessons.is_published', true)
            ->pluck('lessons.id');

        $challengeIds = $course->lessons()
            ->join('chapters as progress_chapters', 'progress_chapters.id', '=', 'lessons.chapter_id')
            ->join('challenges', 'challenges.lesson_id', '=', 'lessons.id')
            ->where('progress_chapters.course_id', $course->getKey())
            ->where('progress_chapters.is_published', true)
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

    public function recalculateForCourse(Course $course): void
    {
        $userIds = $course->userProgress()->pluck('user_id');

        if ($userIds->isEmpty()) {
            return;
        }

        User::query()->whereIn('id', $userIds)->get()->each(function (User $user) use ($course): void {
            $this->recalculate($user, $course);
        });
    }
}
