<?php

namespace Database\Seeders;

use App\Models\Achievement;
use Illuminate\Database\Seeder;

class AchievementSeeder extends Seeder
{
    public function run(): void
    {
        $achievements = [
            ['slug' => 'first-steps', 'name' => 'First Steps', 'description' => 'Complete your first lesson.', 'criteria' => 'lessons_completed', 'threshold' => 1],
            ['slug' => 'first-challenge', 'name' => 'First Challenge', 'description' => 'Complete your first coding challenge.', 'criteria' => 'challenges_completed', 'threshold' => 1],
            ['slug' => 'getting-started', 'name' => 'Getting Started', 'description' => 'Complete five lessons.', 'criteria' => 'lessons_completed', 'threshold' => 5],
            ['slug' => 'problem-solver', 'name' => 'Problem Solver', 'description' => 'Complete three coding challenges.', 'criteria' => 'challenges_completed', 'threshold' => 3],
            ['slug' => 'course-graduate', 'name' => 'Course Graduate', 'description' => 'Complete a full available course.', 'criteria' => 'courses_completed', 'threshold' => 1],
        ];

        foreach ($achievements as $achievement) {
            Achievement::query()->updateOrCreate(['slug' => $achievement['slug']], $achievement);
        }
    }
}
