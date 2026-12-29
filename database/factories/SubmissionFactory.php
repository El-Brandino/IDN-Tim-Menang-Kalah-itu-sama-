<?php

namespace Database\Factories;

use App\Models\Challenge;
use App\Models\Submission;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Submission>
 */
class SubmissionFactory extends Factory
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
            'source_code' => '',
            'execution_status' => 'queued',
            'score' => null,
            'execution_time' => null,
        ];
    }
}
