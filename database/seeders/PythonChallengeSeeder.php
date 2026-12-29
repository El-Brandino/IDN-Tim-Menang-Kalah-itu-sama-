<?php

namespace Database\Seeders;

use App\Models\Challenge;
use App\Models\Chapter;
use App\Models\Course;
use App\Models\Lesson;
use App\Services\Judge0PublicationGate;
use App\Services\RecalculateCourseProgressService;
use Illuminate\Database\Seeder;

class PythonChallengeSeeder extends Seeder
{
    public function run(): void
    {
        $python = Course::query()->where('slug', 'python')->first();
        if ($python === null) {
            return;
        }

        $runnerIsVerified = app(Judge0PublicationGate::class)->ready();

        $chapters = $python->chapters()
            ->where('is_published', true)
            ->with(['lessons' => fn ($query) => $query->where('is_published', true)->orderBy('order_number')])
            ->orderBy('order_number')
            ->get()
            ->keyBy('order_number');

        $challenges = [
            [
                'slug' => 'python-send-the-first-signal',
                'chapter_order' => 1,
                'lesson_order' => 1,
                'title' => 'Send the first signal',
                'instructions' => 'Print exactly Python online so the station confirms your connection.',
                'starter_code' => "print('')",
                'xp_reward' => 20,
                'difficulty' => 'beginner',
                'hints' => ['Wrap the message in quotes inside print().', 'The output must match exactly: Python online.'],
                'game_config' => ['grid' => ['rows' => 3, 'columns' => 5, 'start' => 10, 'goal' => 14, 'path' => [10, 11, 12, 13, 14]], 'objective' => 'Light up the path with your first message.'],
                'tests' => [[null, 'Python online', false]],
            ],
            [
                'slug' => 'python-greet-the-world',
                'chapter_order' => 1,
                'lesson_order' => 2,
                'title' => 'Greet the world',
                'instructions' => 'Print Hello, World! exactly: the classic first program of every explorer.',
                'starter_code' => "print('Hello')",
                'xp_reward' => 25,
                'difficulty' => 'beginner',
                'hints' => ['print() can wrap any text in quotes.', 'Check the comma, the capital letters, and the exclamation mark.'],
                'game_config' => ['grid' => ['rows' => 3, 'columns' => 5, 'start' => 10, 'goal' => 8, 'path' => [10, 11, 12, 13, 8]], 'objective' => 'Open the gate with the classic greeting.'],
                'tests' => [[null, 'Hello, World!', false], [null, 'Hello, World!', true]],
            ],
            [
                'slug' => 'python-repair-the-scanner',
                'chapter_order' => 1,
                'lesson_order' => 3,
                'title' => 'Repair the scanner',
                'instructions' => 'The scanner program has a syntax error on its first line. Fix it so both messages print.',
                'starter_code' => "print('Scanning'\nprint('Done')",
                'xp_reward' => 30,
                'difficulty' => 'beginner',
                'hints' => ['Every ( opened by print( must be closed with ).', 'Run the program and read the line the error points to.'],
                'game_config' => ['grid' => ['rows' => 3, 'columns' => 5, 'start' => 10, 'goal' => 0, 'path' => [10, 5, 0]], 'objective' => 'Repair the scan to unlock the door.'],
                'tests' => [[null, "Scanning\nDone", false]],
            ],
            [
                'slug' => 'python-store-the-energy-reading',
                'chapter_order' => 1,
                'lesson_order' => 4,
                'title' => 'Store the energy reading',
                'instructions' => 'Set the variable energy to 75 so the cell reports its full charge.',
                'starter_code' => "energy = 0\nprint(energy)",
                'xp_reward' => 35,
                'difficulty' => 'beginner',
                'hints' => ['Reassign the variable with energy = 75 before printing it.'],
                'game_config' => ['grid' => ['rows' => 3, 'columns' => 5, 'start' => 10, 'goal' => 3, 'path' => [10, 11, 7, 3]], 'objective' => 'Charge the cell to power the route.'],
                'tests' => [[null, '75', false]],
            ],
            [
                'slug' => 'python-set-the-character-sheet',
                'chapter_order' => 1,
                'lesson_order' => 5,
                'title' => 'Set the character sheet',
                'instructions' => "Create name = 'Nova', level = 3, and ready = True, then print all three separated by spaces.",
                'starter_code' => "name = ''\nlevel = 0\nready = False\nprint(name, level, ready)",
                'xp_reward' => 40,
                'difficulty' => 'beginner',
                'hints' => ['print(a, b, c) separates values with a single space.', 'Strings need quotes; numbers and True do not.'],
                'game_config' => ['grid' => ['rows' => 3, 'columns' => 5, 'start' => 10, 'goal' => 4, 'path' => [10, 6, 7, 8, 4]], 'objective' => 'Fill the passport to identify the explorer.'],
                'tests' => [[null, 'Nova 3 True', false], [null, 'Nova 3 True', true]],
            ],
            [
                'slug' => 'python-multiply-the-step-distance',
                'chapter_order' => 1,
                'lesson_order' => 6,
                'title' => 'Multiply the step distance',
                'instructions' => 'Read two whole numbers from standard input and print their product (multiplication).',
                'starter_code' => "first = int(input())\nsecond = int(input())\nprint(first)",
                'xp_reward' => 45,
                'difficulty' => 'beginner',
                'hints' => ['Multiply with *, not +.', 'Convert both inputs with int() before calculating.'],
                'game_config' => ['grid' => ['rows' => 3, 'columns' => 5, 'start' => 10, 'goal' => 4, 'path' => [10, 6, 2, 3, 4]], 'objective' => 'Scale the bridge to cross safely.'],
                'tests' => [['5\n4', '20', false], ['3\n3', '9', true]],
            ],
            [
                'slug' => 'python-build-the-introduction',
                'chapter_order' => 1,
                'lesson_order' => 7,
                'title' => 'Build the introduction',
                'instructions' => 'Read a name and a level, then print an introduction like Nova is level 3 using an f-string.',
                'starter_code' => "name = input()\nlevel = input()\nprint(name)",
                'xp_reward' => 50,
                'difficulty' => 'beginner',
                'hints' => ['Prefix the string with f and put variables inside curly braces.', 'Keep the words is level exactly as required.'],
                'game_config' => ['grid' => ['rows' => 3, 'columns' => 5, 'start' => 10, 'goal' => 3, 'path' => [10, 5, 6, 7, 3]], 'objective' => 'Announce the explorer to open the roster.'],
                'tests' => [['Nova\n3', 'Nova is level 3', false], ['Ada\n7', 'Ada is level 7', true]],
            ],
            [
                'slug' => 'python-combine-the-reserves',
                'chapter_order' => 1,
                'lesson_order' => 8,
                'title' => 'Combine the reserves',
                'instructions' => 'Read two whole numbers and print (first + second) * 2.',
                'starter_code' => "first = int(input())\nsecond = int(input())\nprint(first + second)",
                'xp_reward' => 60,
                'difficulty' => 'beginner',
                'hints' => ['Parentheses change the order of operations.', 'Multiply AFTER adding.'],
                'game_config' => ['grid' => ['rows' => 3, 'columns' => 5, 'start' => 10, 'goal' => 9, 'path' => [10, 11, 12, 13, 8, 9]], 'objective' => 'Double the reserves to flood the corridor.'],
                'tests' => [['5\n2', '14', false], ['10\n0', '20', true]],
            ],
            [
                'slug' => 'python-convert-the-treasure',
                'chapter_order' => 1,
                'lesson_order' => 9,
                'title' => 'Convert the treasure',
                'instructions' => 'The treasure arrives as text. Read it, convert it to a whole number, add 10, and print the result.',
                'starter_code' => "treasure = input()\nprint(treasure)",
                'xp_reward' => 70,
                'difficulty' => 'beginner',
                'hints' => ['Wrap the value with int() before adding.', 'You cannot add a number to text directly.'],
                'game_config' => ['grid' => ['rows' => 3, 'columns' => 5, 'start' => 10, 'goal' => 2, 'path' => [10, 11, 7, 6, 2]], 'objective' => 'Convert the loot to claim the chest.'],
                'tests' => [['40', '50', false], ['7', '17', true]],
            ],
            [
                'slug' => 'python-the-baby-steps-trial',
                'chapter_order' => 1,
                'lesson_order' => 10,
                'title' => 'The Baby Steps trial',
                'instructions' => 'Read two values, convert them to whole numbers, add them, and print the result as Total: <sum>.',
                'starter_code' => "first = input()\nsecond = input()\nprint(first + second)",
                'xp_reward' => 100,
                'difficulty' => 'intermediate',
                'hints' => ['Convert both inputs with int() before adding.', "Build the message with an f-string: f'Total: {total}'"],
                'game_config' => ['grid' => ['rows' => 3, 'columns' => 5, 'start' => 10, 'goal' => 4, 'path' => [10, 5, 6, 7, 8, 4]], 'objective' => 'Solve the final puzzle to complete the world.'],
                'tests' => [['30\n15', 'Total: 45', false], ['12\n8', 'Total: 20', true]],
            ],
        ];

        $syncedChallengeIds = [];

        foreach ($challenges as $attributes) {
            $chapter = $chapters->get($attributes['chapter_order']);
            $lesson = $chapter?->lessons->firstWhere('order_number', $attributes['lesson_order']);

            if ($lesson === null) {
                continue;
            }

            $challenge = Challenge::query()->where('slug', $attributes['slug'])->first();

            if ($challenge === null) {
                $challenge = Challenge::query()
                    ->whereNull('slug')
                    ->where('lesson_id', $lesson->getKey())
                    ->where('title', $attributes['title'])
                    ->orderBy('id')
                    ->first();
            }

            $challenge ??= new Challenge;
            $challenge->forceFill([
                'lesson_id' => $lesson->getKey(),
                'slug' => $attributes['slug'],
                'title' => $attributes['title'],
                'instructions' => $attributes['instructions'],
                'language' => 'python',
                'starter_code' => $attributes['starter_code'],
                'xp_reward' => $attributes['xp_reward'],
                'difficulty' => $attributes['difficulty'],
                'hints' => $attributes['hints'],
                'game_config' => $attributes['game_config'],
                'is_published' => $runnerIsVerified,
            ])->save();
            $syncedChallengeIds[] = $challenge->getKey();

            $testOrders = [];

            foreach ($attributes['tests'] as $testIndex => [$input, $output, $hidden]) {
                $orderNumber = $testIndex + 1;
                $testOrders[] = $orderNumber;

                $challenge->testCases()->updateOrCreate(
                    ['order_number' => $orderNumber],
                    ['input_data' => $input, 'expected_output' => $output, 'is_hidden' => $hidden],
                );
            }

            $challenge->testCases()->whereNotIn('order_number', $testOrders)->delete();
        }

        $pythonLessonIds = Lesson::query()
            ->whereIn('chapter_id', Chapter::query()->where('course_id', $python->getKey())->select('id'))
            ->pluck('id');

        Challenge::query()
            ->whereIn('lesson_id', $pythonLessonIds)
            ->whereNotIn('id', $syncedChallengeIds)
            ->where('is_published', true)
            ->update(['is_published' => false]);

        app(RecalculateCourseProgressService::class)->recalculateForCourse($python);
    }
}
