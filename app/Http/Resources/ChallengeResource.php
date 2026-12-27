<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ChallengeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'instructions' => $this->instructions,
            'language' => $this->language,
            'starter_code' => $this->starter_code,
            'difficulty' => $this->difficulty,
            'xp_reward' => $this->xp_reward,
            'hints' => $this->hints ?? [],
            'game_config' => $this->game_config ?? [],
            'lesson' => [
                'id' => $this->lesson->id,
                'title' => $this->lesson->title,
                'learning_objective' => $this->lesson->learning_objective,
                'course_id' => $this->lesson->chapter->course->id,
                'course_title' => $this->lesson->chapter->course->title,
            ],
            'progress' => $this->whenLoaded('userProgress', function (): array {
                $progress = $this->userProgress->first();

                return [
                    'status' => $progress?->status ?? 'not_started',
                    'attempts' => $progress?->attempts ?? 0,
                    'best_score' => $progress?->best_score ?? 0,
                    'completed' => $progress?->status === 'completed',
                ];
            }),
        ];
    }
}
