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
        return [
            'id' => $this->id,
            'title' => $this->title,
            'content' => $this->when(! ($this->locked ?? false), $this->content),
            'learning_objective' => $this->when(! ($this->locked ?? false), $this->learning_objective),
            'example_code' => $this->when(! ($this->locked ?? false), $this->example_code),
            'expected_output' => $this->when(! ($this->locked ?? false), $this->expected_output),
            'order_number' => $this->order_number,
            'completed' => $this->whenLoaded(
                'userProgress',
                fn (): bool => $this->userProgress->contains('status', 'completed'),
            ),
            'locked' => (bool) ($this->locked ?? false),
            'previous_lesson_id' => $this->when(isset($this->previous_lesson_id), $this->previous_lesson_id),
            'next_lesson_id' => $this->when(isset($this->next_lesson_id), $this->next_lesson_id),
            'next_lesson_unlocked' => $this->when(isset($this->next_lesson_unlocked), (bool) $this->next_lesson_unlocked),
            'challenge' => $this->whenLoaded('challenges', function (): ?array {
                $challenge = $this->challenges->first();

                return $challenge === null ? null : [
                    'id' => $challenge->id,
                    'title' => $challenge->title,
                    'completed' => $challenge->relationLoaded('userProgress') && $challenge->userProgress->contains('status', 'completed'),
                ];
            }),
        ];
    }
}
