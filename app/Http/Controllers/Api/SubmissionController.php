<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\SubmissionResource;
use App\Models\Submission;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class SubmissionController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        /** @var User $user */
        $user = $request->user();

        return SubmissionResource::collection(
            $user->submissions()->with('challenge')->latest('id')->limit(50)->get(),
        );
    }

    public function show(Request $request, int $submission): SubmissionResource
    {
        /** @var User $user */
        $user = $request->user();
        $submission = Submission::query()
            ->whereKey($submission)
            ->where('user_id', $user->getKey())
            ->with('challenge')
            ->firstOrFail();

        return new SubmissionResource($submission);
    }
}
