<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateProfileRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\LevelProgressionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProfileController extends Controller
{
    public function show(Request $request, LevelProgressionService $levels): array
    {
        /** @var User $user */
        $user = $request->user();

        return [
            'user' => (new UserResource($user))->resolve($request),
            'level' => $levels->summary($user->xp),
            'stats' => [
                'lessons_completed' => $user->lessonProgress()->where('status', 'completed')->count(),
                'challenges_completed' => $user->challengeProgress()->where('status', 'completed')->count(),
                'courses_completed' => $user->courseProgress()->where('status', 'completed')->count(),
                'achievements_earned' => $user->earnedAchievements()->count(),
            ],
        ];
    }

    public function update(UpdateProfileRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $user->fill($request->validated())->save();

        return response()->json(['user' => (new UserResource($user->fresh()))->resolve($request)]);
    }
}
