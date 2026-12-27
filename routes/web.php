<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::view('/', 'app')->name('app');
Route::view('/dashboard', 'app')->name('dashboard');
Route::view('/courses', 'app')->name('courses.index');
Route::view('/courses/{course}', 'app')->name('courses.show');
Route::view('/lessons/{lesson}', 'app')->name('lessons.show');
Route::view('/challenges/{challenge}', 'app')->name('challenges.show');
Route::view('/profile', 'app')->name('profile.show');
Route::view('/achievements', 'app')->name('achievements.index');
Route::view('/login', 'app')->name('login');
Route::view('/register', 'app')->name('register');

Route::fallback(function (Request $request) {
    abort_if($request->is('api', 'api/*'), 404);

    return response()->view('app');
});
