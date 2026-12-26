<?php

namespace Database\Factories;

use App\Models\Chapter;
use App\Models\Lesson;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Lesson>
 */
class LessonFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'chapter_id' => Chapter::factory(),
            'title' => fake()->sentence(3),
            'content' => fake()->paragraph(),
            'learning_objective' => fake()->sentence(),
            'example_code' => null,
            'expected_output' => null,
            'order_number' => 1,
            'is_published' => true,
        ];
    }
}
