<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AchievementResource extends JsonResource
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
            'slug' => $this->slug,
            'name' => $this->name,
            'description' => $this->description,
            'criteria' => $this->criteria,
            'threshold' => $this->threshold,
            'earned' => (bool) ($this->earned ?? false),
            'earned_at' => $this->earned_at ?? null,
        ];
    }
}
