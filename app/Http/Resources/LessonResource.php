<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LessonResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $locked = (bool) ($this->locked ?? false);
        $challenges = $this->relationLoaded('challenges')
            ? $this->challenges
                ->sortBy('id')
                ->values()
                ->map(fn ($challenge): array => [
                    'id' => $challenge->id,
                    'title' => $challenge->title,
                    'completed' => $challenge->relationLoaded('userProgress') && $challenge->userProgress->contains('status', 'completed'),
                ])
                ->all()
            : null;

        return [
            'id' => $this->id,
            'title' => $this->title,
            'content' => $this->when(! $locked, $this->content),
            'learning_objective' => $this->learning_objective,
            'example_code' => $this->when(! $locked, $this->example_code),
            'expected_output' => $this->when(! $locked, $this->expected_output),
            'order_number' => $this->order_number,
            'course' => $this->when(
                $this->relationLoaded('chapter') && $this->chapter?->relationLoaded('course'),
                fn (): array => [
                    'id' => $this->chapter->course->id,
                    'title' => $this->chapter->course->title,
                ],
            ),
            'completed' => $this->whenLoaded(
                'userProgress',
                fn (): bool => $this->userProgress->contains('status', 'completed'),
            ),
            'locked' => $locked,
            'previous_lesson_id' => $this->when(isset($this->previous_lesson_id), $this->previous_lesson_id),
            'next_lesson_id' => $this->when(isset($this->next_lesson_id), $this->next_lesson_id),
            'next_lesson_unlocked' => $this->when(isset($this->next_lesson_unlocked), (bool) $this->next_lesson_unlocked),
            'challenge' => $this->when($challenges !== null, fn (): ?array => $challenges[0] ?? null),
            'challenges' => $this->when($challenges !== null, fn (): array => $challenges ?? []),
        ];
    }
}
