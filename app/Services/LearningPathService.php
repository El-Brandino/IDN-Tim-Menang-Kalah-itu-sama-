<?php

namespace App\Services;

use App\Models\Challenge;
use App\Models\Chapter;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\User;
use App\Models\UserCourseProgress;
use Illuminate\Support\Collection;

class LearningPathService
{
    /** @return Collection<int, Lesson> */
    public function orderedLessons(Course $course): Collection
    {
        if (! $course->is_published || $course->archived_at !== null) {
            return collect();
        }

        return Lesson::query()
            ->join('chapters as learning_chapters', 'learning_chapters.id', '=', 'lessons.chapter_id')
            ->where('learning_chapters.course_id', $course->getKey())
            ->where('learning_chapters.is_published', true)
            ->where('lessons.is_published', true)
            ->select('lessons.*')
            ->with('chapter')
            ->orderBy('learning_chapters.order_number')
            ->orderBy('lessons.order_number')
            ->get();
    }

    public function isLessonUnlocked(User $user, Lesson $lesson): bool
    {
        $course = $lesson->chapter->course;
        $orderedIds = $this->orderedLessons($course)->modelKeys();
        $lessonIndex = array_search($lesson->getKey(), $orderedIds, true);
        if ($lessonIndex === false) {
            return false;
        }

        $previousIds = array_slice($orderedIds, 0, $lessonIndex);
        if ($previousIds === []) {
            return true;
        }

        return $user->lessonProgress()
            ->where('status', 'completed')
            ->whereIn('lesson_id', $previousIds)
            ->count() === count($previousIds);
    }

    /** @return array{status: string, progress_percentage: int, lessons_completed: int, lessons_total: int} */
    public function chapterSummary(User $user, Chapter $chapter): array
    {
        $course = $chapter->course;
        $previousLessonIds = $course->lessons()
            ->join('chapters as previous_chapters', 'previous_chapters.id', '=', 'lessons.chapter_id')
            ->where('previous_chapters.order_number', '<', $chapter->order_number)
            ->where('previous_chapters.is_published', true)
            ->where('lessons.is_published', true)
            ->pluck('lessons.id');
        $isUnlocked = $previousLessonIds->isEmpty()
            || $user->lessonProgress()->where('status', 'completed')->whereIn('lesson_id', $previousLessonIds)->count() === $previousLessonIds->count();
        $lessonIds = $chapter->lessons()->where('is_published', true)->pluck('lessons.id');
        $total = $lessonIds->count();
        $completed = $user->lessonProgress()->where('status', 'completed')->whereIn('lesson_id', $lessonIds)->count();
        $percentage = $total === 0 ? 0 : (int) floor(($completed / $total) * 100);

        return [
            'status' => ! $isUnlocked ? 'locked' : ($total > 0 && $completed === $total ? 'completed' : ($completed > 0 ? 'in_progress' : 'available')),
            'progress_percentage' => $percentage,
            'lessons_completed' => $completed,
            'lessons_total' => $total,
        ];
    }

    public function recordLastLesson(User $user, Lesson $lesson): UserCourseProgress
    {
        $progress = $user->courseProgress()->firstOrNew(['course_id' => $lesson->chapter->course_id]);
        $progress->last_lesson_id = $lesson->getKey();
        if ($progress->status !== 'completed') {
            $progress->status = 'in_progress';
        }
        $progress->save();

        return $progress;
    }

    public function continueLesson(UserCourseProgress $progress, User $user): ?Lesson
    {
        $target = $this->continueTarget($progress, $user);

        return $target['lesson'] ?? null;
    }

    /**
     * Determine the next actionable item for a course: an unfinished lesson when available,
     * otherwise an unsolved published challenge for a completed lesson.
     *
     * @return array{lesson: Lesson, challenge: ?Challenge}|null
     */
    public function continueTarget(UserCourseProgress $progress, User $user): ?array
    {
        $course = $progress->course;
        if ($course === null || ! $course->is_published || $course->archived_at !== null) {
            return null;
        }

        $lessons = $this->orderedLessons($course);
        $lastLesson = $progress->lastLesson;

        if ($lastLesson !== null && $lastLesson->is_published && $this->isLessonUnlocked($user, $lastLesson)) {
            $lastLessonCompleted = $user->lessonProgress()
                ->where('lesson_id', $lastLesson->getKey())
                ->where('status', 'completed')
                ->exists();
            if (! $lastLessonCompleted) {
                return ['lesson' => $lastLesson, 'challenge' => null];
            }
        }

        foreach ($lessons as $lesson) {
            $completed = $user->lessonProgress()
                ->where('lesson_id', $lesson->getKey())
                ->where('status', 'completed')
                ->exists();
            if (! $completed && $this->isLessonUnlocked($user, $lesson)) {
                return ['lesson' => $lesson, 'challenge' => null];
            }
        }

        foreach ($lessons as $lesson) {
            $challenges = $lesson->challenges()->where('is_published', true)->orderBy('id')->get();
            foreach ($challenges as $challenge) {
                $completed = $user->challengeProgress()
                    ->where('challenge_id', $challenge->getKey())
                    ->where('status', 'completed')
                    ->exists();
                if (! $completed) {
                    return ['lesson' => $lesson, 'challenge' => $challenge];
                }
            }
        }

        return null;
    }
}
