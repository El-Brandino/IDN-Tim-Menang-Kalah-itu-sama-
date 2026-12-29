<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CourseProgressResource;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ProgressController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        /** @var User $user */
        $user = $request->user();

        return CourseProgressResource::collection(
            $user->courseProgress()
                ->with('course')
                ->whereHas('course', fn ($query) => $query->active())
                ->latest('updated_at')
                ->get(),
        );
    }
}
