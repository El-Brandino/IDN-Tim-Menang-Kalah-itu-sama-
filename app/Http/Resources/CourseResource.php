<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CourseResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $hasPublishedLessons = $this->is_published && $this->published_lessons_count > 0;
        $hasPublishedChallenges = $this->is_published && $this->published_challenge_lessons_count > 0;

        return [
            'id' => $this->id,
            'title' => $this->title,
            'slug' => $this->slug,
            'language' => $this->language,
            'mark' => match ($this->language) {
                'python' => 'PY',
                'javascript' => 'JS',
                'html-css' => '</>',
                default => strtoupper(substr($this->language, 0, 2)),
            },
            'description' => $this->description,
            'difficulty' => $this->difficulty,
            'thumbnail' => $this->thumbnail,
            'is_published' => $this->is_published,
            'status' => $hasPublishedLessons ? 'available' : 'coming_soon',
            'lessons_available' => $hasPublishedLessons,
            'challenges_available' => $hasPublishedChallenges,
            'chapters_count' => $this->is_published ? $this->published_chapters_count : 0,
            'lessons_count' => $hasPublishedLessons ? $this->published_lessons_count : 0,
            'progress_percentage' => $this->whenLoaded(
                'userProgress',
                fn (): ?int => $this->userProgress->first()?->progress_percentage,
            ),
            'last_lesson_id' => $this->whenLoaded('userProgress', fn (): ?int => $this->userProgress->first()?->last_lesson_id),
            'chapters' => ChapterResource::collection($this->whenLoaded('chapters')),
        ];
    }
}
