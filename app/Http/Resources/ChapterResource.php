<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ChapterResource extends JsonResource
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
            'description' => $this->description,
            'order_number' => $this->order_number,
            'status' => $this->path_summary['status'] ?? 'available',
            'progress_percentage' => $this->path_summary['progress_percentage'] ?? 0,
            'lessons_completed' => $this->path_summary['lessons_completed'] ?? 0,
            'lessons_total' => $this->path_summary['lessons_total'] ?? $this->lessons->count(),
            'lessons' => LessonResource::collection($this->whenLoaded('lessons')),
        ];
    }
}
