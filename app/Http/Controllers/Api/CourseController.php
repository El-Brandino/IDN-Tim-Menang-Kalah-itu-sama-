<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ChapterResource;
use App\Http\Resources\CourseResource;
use App\Models\Course;
use App\Models\User;
use App\Services\LearningPathService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Collection;

class CourseController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        /** @var User|null $user */
        $user = $request->user('sanctum');

        return CourseResource::collection(
            $this->courseQuery($user)->where('is_published', true)->get(),
        );
    }

    public function show(Request $request, Course $course): CourseResource
    {
        /** @var User|null $user */
        $user = $request->user('sanctum');
        $course = $this->courseQuery($user)->findOrFail($course->getKey());

        return new CourseResource($course);
    }

    public function chapters(Request $request, Course $course, LearningPathService $learningPath): AnonymousResourceCollection
    {
        $course = Course::query()->whereNull('archived_at')->findOrFail($course->getKey());

        if (! $course->is_published) {
            return ChapterResource::collection(new Collection);
        }

        /** @var User|null $user */
        $user = $request->user('sanctum');
        $chapters = $course->chapters()
            ->where('is_published', true)
            ->with(['lessons' => function (Relation $query) use ($user): void {
                $query->where('is_published', true);
                $query->with(['challenges' => function (Relation $challenges) use ($user): void {
                    $challenges->where('is_published', true)->orderBy('id')->select(['id', 'lesson_id', 'title']);
                    if ($user instanceof User) {
                        $challenges->with(['userProgress' => fn (Relation $progress) => $progress->whereBelongsTo($user)]);
                    }
                }]);

                if ($user instanceof User) {
                    $query->with(['userProgress' => fn (Relation $progress) => $progress->whereBelongsTo($user)]);
                }
            }])
            ->get();

        foreach ($chapters as $chapter) {
            $chapter->setRelation('course', $course);
            $chapter->setAttribute('path_summary', $user instanceof User
                ? $learningPath->chapterSummary($user, $chapter)
                : ['status' => 'available', 'progress_percentage' => 0, 'lessons_completed' => 0, 'lessons_total' => $chapter->lessons->count()]);
            foreach ($chapter->lessons as $lesson) {
                $lesson->setRelation('chapter', $chapter);
                $lesson->setAttribute('locked', $user instanceof User && ! $learningPath->isLessonUnlocked($user, $lesson));
            }
        }

        return ChapterResource::collection($chapters);
    }

    /** @return Builder<Course> */
    private function courseQuery(?User $user): Builder
    {
        $query = Course::query()->whereNull('archived_at')->withCount([
            'chapters as published_chapters_count' => fn (Builder $chapters): Builder => $chapters->where('is_published', true),
            'lessons as published_lessons_count' => fn (Builder $lessons): Builder => $lessons
                ->where('lessons.is_published', true)
                ->whereHas('chapter', fn (Builder $chapter): Builder => $chapter->where('is_published', true)),
            'lessons as published_challenge_lessons_count' => fn (Builder $lessons): Builder => $lessons
                ->where('lessons.is_published', true)
                ->whereHas('chapter', fn (Builder $chapter): Builder => $chapter->where('is_published', true))
                ->whereHas('challenges', fn (Builder $challenges): Builder => $challenges->where('challenges.is_published', true)),
        ])->orderByDesc('is_published')->orderBy('title');

        if ($user instanceof User) {
            $query->with(['userProgress' => fn (Relation $progress) => $progress->whereBelongsTo($user)]);
        }

        return $query;
    }
}
