<?php

namespace Database\Factories;

use App\Models\Challenge;
use App\Models\User;
use App\Models\UserChallengeProgress;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<UserChallengeProgress>
 */
class UserChallengeProgressFactory extends Factory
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
            'challenge_id' => Challenge::factory(),
            'status' => 'in_progress',
            'attempts' => 0,
            'best_score' => null,
            'completed_at' => null,
        ];
    }
}
