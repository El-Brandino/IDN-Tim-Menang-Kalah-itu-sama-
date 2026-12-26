<?php

namespace Database\Factories;

use App\Models\Challenge;
use App\Models\ChallengeTestCase;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ChallengeTestCase>
 */
class ChallengeTestCaseFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'challenge_id' => Challenge::factory(),
            'input_data' => null,
            'expected_output' => fake()->word(),
            'is_hidden' => false,
            'order_number' => 1,
        ];
    }
}
