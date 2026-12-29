<?php

namespace Database\Factories;

use App\Models\Challenge;
use App\Models\Lesson;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Challenge>
 */
class ChallengeFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'lesson_id' => Lesson::factory(),
            'title' => fake()->sentence(3),
            'instructions' => fake()->paragraph(),
            'language' => 'python',
            'starter_code' => '',
            'xp_reward' => 100,
            'difficulty' => 'beginner',
            'is_published' => true,
        ];
    }
}
