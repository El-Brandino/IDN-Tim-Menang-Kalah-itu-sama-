<?php

namespace Database\Seeders;

use App\Models\Course;
use App\Services\Judge0HealthCheckService;
use App\Services\RecalculateCourseProgressService;
use Illuminate\Database\Seeder;

class PythonChallengeSeeder extends Seeder
{
    public function run(): void
    {
        $python = Course::query()->where('slug', 'python-fundamentals')->first();
        if ($python === null) {
            return;
        }

        $runnerIsVerified = (bool) config('judge0.enabled')
            && (bool) config('judge0.verified')
            && app(Judge0HealthCheckService::class)->check()['healthy'];

        $lessons = $python->lessons()->orderBy('lessons.order_number')->take(3)->get();
        $challenges = [
            [
                'title' => 'Restore the energy cell',
                'instructions' => 'Create a variable named energy with the value 75, then print it to restore the cell.',
                'starter_code' => "energy = 0\nprint(energy)",
                'xp_reward' => 40,
                'difficulty' => 'beginner',
                'hints' => ['Assign 75 with energy = 75.', 'Print the variable with print(energy).'],
                'game_config' => ['grid' => ['rows' => 3, 'columns' => 5, 'start' => 10, 'goal' => 4, 'path' => [10, 9, 8, 3, 4]], 'objective' => 'Power the cell to open the next tile.'],
                'tests' => [[null, '75', false], [null, '75', true]],
            ],
            [
                'title' => 'Combine the reserve cells',
                'instructions' => 'Read two whole numbers from standard input, add them, and print the total.',
                'starter_code' => "first = int(input())\nsecond = int(input())\nprint(first + second)",
                'xp_reward' => 50,
                'difficulty' => 'beginner',
                'hints' => ['Use int(input()) to read each number.', 'Print first + second.'],
                'game_config' => ['grid' => ['rows' => 3, 'columns' => 5, 'start' => 10, 'goal' => 2, 'path' => [10, 9, 8, 7, 2]], 'objective' => 'Combine both cells to unlock the power route.'],
                'tests' => [['30\n15', '45', false], ['12\n8', '20', true]],
            ],
            [
                'title' => 'Check the airlock threshold',
                'instructions' => 'Read the energy value. Print OPEN when it is at least 50; otherwise print LOCKED.',
                'starter_code' => "energy = int(input())\nif energy >= 50:\n    print('OPEN')\nelse:\n    print('LOCKED')",
                'xp_reward' => 60,
                'difficulty' => 'beginner',
                'hints' => ['Compare energy with 50 using >=.', 'Put OPEN under if and LOCKED under else.'],
                'game_config' => ['grid' => ['rows' => 3, 'columns' => 5, 'start' => 10, 'goal' => 0, 'path' => [10, 5, 0]], 'objective' => 'Choose the correct route through the airlock.'],
                'tests' => [['75', 'OPEN', false], ['20', 'LOCKED', false], ['50', 'OPEN', true], ['49', 'LOCKED', true]],
            ],
        ];

        foreach ($challenges as $index => $attributes) {
            $lesson = $lessons->get($index);
            if ($lesson === null) {
                continue;
            }

            $challenge = $lesson->challenges()->updateOrCreate(
                ['title' => $attributes['title']],
                [
                    'instructions' => $attributes['instructions'],
                    'language' => 'python',
                    'starter_code' => $attributes['starter_code'],
                    'xp_reward' => $attributes['xp_reward'],
                    'difficulty' => $attributes['difficulty'],
                    'hints' => $attributes['hints'],
                    'game_config' => $attributes['game_config'],
                    'is_published' => $runnerIsVerified,
                ],
            );

            foreach ($attributes['tests'] as $testIndex => [$input, $output, $hidden]) {
                $challenge->testCases()->updateOrCreate(
                    ['order_number' => $testIndex + 1],
                    ['input_data' => $input, 'expected_output' => $output, 'is_hidden' => $hidden],
                );
            }
        }

        app(RecalculateCourseProgressService::class)->recalculateForCourse($python);
    }
}
