<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SubmissionResource extends JsonResource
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
            'challenge_id' => $this->challenge_id,
            'challenge' => $this->whenLoaded('challenge', fn (): array => [
                'id' => $this->challenge->id,
                'title' => $this->challenge->title,
                'lesson_id' => $this->challenge->lesson_id,
            ]),
            'source_code' => $this->source_code,
            'execution_status' => $this->execution_status,
            'score' => $this->score,
            'passed_tests' => $this->passed_tests,
            'total_tests' => $this->total_tests,
            'execution_time_ms' => $this->execution_time,
            'output' => $this->output,
            'error_message' => $this->error_message,
            'created_at' => $this->created_at,
        ];
    }
}
