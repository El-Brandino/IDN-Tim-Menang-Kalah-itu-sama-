<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AchievementResource;
use App\Http\Resources\CourseProgressResource;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\LearningPathService;
use App\Services\LevelProgressionService;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function show(Request $request, LearningPathService $learningPath, LevelProgressionService $levels): array
    {
        /** @var User $user */
        $user = $request->user();
        $progress = $user->courseProgress()
            ->with(['course', 'lastLesson'])
            ->whereHas('course', fn ($query) => $query->active())
            ->latest('updated_at')
            ->get();
        $continue = null;
        $continueLesson = null;
        $continueChallenge = null;
        foreach ($progress as $courseProgress) {
            if (! $courseProgress->course) {
                continue;
            }

            $target = $learningPath->continueTarget($courseProgress, $user);
            if ($target !== null) {
                $continue = $courseProgress;
                $continueLesson = $target['lesson'];
                $continueChallenge = $target['challenge'];
                break;
            }
        }
        $earned = $user->earnedAchievements()->with('achievement')->latest('earned_at')->take(4)->get();
        $recentLessons = $user->lessonProgress()
            ->with('lesson.chapter.course')
            ->where('status', 'completed')
            ->whereHas('lesson.chapter.course', fn ($query) => $query->active())
            ->latest('completed_at')
            ->take(5)
            ->get();
        $recentChallenges = $user->challengeProgress()
            ->with('challenge.lesson.chapter.course')
            ->where('status', 'completed')
            ->whereHas('challenge.lesson.chapter.course', fn ($query) => $query->active())
            ->latest('completed_at')
            ->take(5)
            ->get();

        return [
            'user' => (new UserResource($user))->resolve($request),
            'level' => $levels->summary($user->xp),
            'overall_progress_percentage' => $progress->isEmpty() ? 0 : (int) floor($progress->avg('progress_percentage')),
            'courses_started' => $progress->count(),
            'courses_completed' => $progress->where('status', 'completed')->count(),
            'courses' => CourseProgressResource::collection($progress)->resolve($request),
            'continue_learning' => $continueLesson && $continue ? [
                'lesson_id' => $continueLesson->id,
                'lesson_title' => $continueLesson->title,
                'challenge_id' => $continueChallenge?->id,
                'challenge_title' => $continueChallenge?->title,
                'course_id' => $continue->course->id,
                'course_title' => $continue->course->title,
                'course_slug' => $continue->course->slug,
                'course_language' => $continue->course->language,
                'progress_percentage' => $continue->progress_percentage,
            ] : null,
            'recent_activity' => $recentLessons->map(fn ($item) => [
                'type' => 'lesson', 'title' => $item->lesson->title, 'course' => $item->lesson->chapter->course->title, 'completed_at' => $item->completed_at,
            ])->concat($recentChallenges->map(fn ($item) => [
                'type' => 'challenge', 'title' => $item->challenge->title, 'course' => $item->challenge->lesson->chapter->course->title, 'completed_at' => $item->completed_at,
            ]))->sortByDesc('completed_at')->take(6)->values()->all(),
            'completed_challenges' => $user->challengeProgress()
                ->where('status', 'completed')
                ->whereHas('challenge.lesson.chapter.course', fn ($query) => $query->active())
                ->count(),
            'achievements' => $earned->map(function ($award) use ($request) {
                $achievement = $award->achievement;
                $achievement->setAttribute('earned', true);
                $achievement->setAttribute('earned_at', $award->earned_at);

                return (new AchievementResource($achievement))->resolve($request);
            })->values()->all(),
        ];
    }
}
