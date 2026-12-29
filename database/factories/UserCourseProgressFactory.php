<?php

namespace Database\Factories;

use App\Models\Course;
use App\Models\User;
use App\Models\UserCourseProgress;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<UserCourseProgress>
 */
class UserCourseProgressFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'course_id' => Course::factory(),
            'status' => 'in_progress',
            'progress_percentage' => 0,
            'completed_at' => null,
        ];
    }
}
