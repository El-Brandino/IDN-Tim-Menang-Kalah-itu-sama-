<?php

use App\Http\Controllers\Api\AchievementController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ChallengeController;
use App\Http\Controllers\Api\CourseController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\LessonController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\ProgressController;
use App\Http\Controllers\Api\RunnerHealthController;
use App\Http\Controllers\Api\SubmissionController;
use Illuminate\Support\Facades\Route;

Route::middleware('throttle:10,1')->group(function (): void {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
});

Route::get('/courses', [CourseController::class, 'index'])->name('api.courses.index');
Route::get('/courses/{course}', [CourseController::class, 'show'])->name('api.courses.show');
Route::get('/courses/{course}/chapters', [CourseController::class, 'chapters'])->name('api.courses.chapters');

Route::middleware('auth:sanctum')->group(function (): void {
    Route::get('/user', [AuthController::class, 'user'])->name('api.user');
    Route::post('/logout', [AuthController::class, 'logout'])->name('api.logout');
    Route::get('/progress', [ProgressController::class, 'index'])->name('api.progress.index');
    Route::get('/dashboard', [DashboardController::class, 'show'])->name('api.dashboard');
    Route::get('/profile', [ProfileController::class, 'show'])->name('api.profile.show');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('api.profile.update');
    Route::get('/achievements', [AchievementController::class, 'index'])->name('api.achievements.index');
    Route::get('/submissions', [SubmissionController::class, 'index'])->name('api.submissions.index');
    Route::get('/submissions/{submission}', [SubmissionController::class, 'show'])->whereNumber('submission')->name('api.submissions.show');
    Route::get('/lessons/{lesson}', [LessonController::class, 'show'])->whereNumber('lesson')->middleware('throttle:30,1,lesson-page')->name('api.lessons.show');
    Route::post('/lessons/{lesson}/prepare', [LessonController::class, 'prepare'])->whereNumber('lesson')->middleware('throttle:10,1,lesson-prepare')->name('api.lessons.prepare');
    Route::post('/lessons/{lesson}/complete', [LessonController::class, 'complete'])->whereNumber('lesson')->middleware('throttle:lesson-completions')->name('api.lessons.complete');
    Route::post('/lessons/{lesson}/run', [LessonController::class, 'run'])->whereNumber('lesson')->middleware('throttle:5,1,lesson-run')->name('api.lessons.run');
    Route::get('/challenges/{challenge}', [ChallengeController::class, 'show'])->whereNumber('challenge')->middleware('throttle:10,1,challenge-page')->name('api.challenges.show');
    Route::post('/challenges/{challenge}/run', [ChallengeController::class, 'run'])->whereNumber('challenge')->middleware('throttle:5,1,challenge-run')->name('api.challenges.run');
    Route::get('/runner/health', [RunnerHealthController::class, 'show'])->middleware('throttle:2,1,runner-health')->name('api.runner.health');
});
