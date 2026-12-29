<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AchievementResource;
use App\Models\Achievement;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AchievementController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        /** @var User $user */
        $user = $request->user();
        $earned = $user->earnedAchievements()->get()->keyBy('achievement_id');
        $achievements = Achievement::query()->orderBy('id')->get();
        foreach ($achievements as $achievement) {
            $award = $earned->get($achievement->id);
            $achievement->setAttribute('earned', $award !== null);
            $achievement->setAttribute('earned_at', $award?->earned_at);
        }

        return AchievementResource::collection($achievements);
    }
}
