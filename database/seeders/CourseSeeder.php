<?php

namespace Database\Seeders;

use App\Models\Course;
use Illuminate\Database\Seeder;

class CourseSeeder extends Seeder
{
    public function run(): void
    {
        $python = Course::query()->updateOrCreate(
            ['slug' => 'python-fundamentals'],
            [
                'title' => 'Python Fundamentals',
                'language' => 'python',
                'description' => 'Build a strong first foundation with clear explanations and hands-on practice.',
                'difficulty' => 'beginner',
                'is_published' => true,
            ],
        );

        $chapter = $python->chapters()->updateOrCreate(
            ['order_number' => 1],
            [
                'title' => 'Python Essentials',
                'description' => 'Five building blocks for your first Python programs.',
                'is_published' => true,
            ],
        );

        $lessons = [
            [
                'title' => 'Variables: Store robot energy',
                'learning_objective' => 'Create and update named values, then use their values in a program.',
                'content' => 'A variable is a name that refers to a value. Python creates or updates that name when you use the assignment operator =. Names are case-sensitive and should describe the data they hold. Values can be numbers, text in quotes, or other types. Assignment is not the same as mathematical equality: energy = 75 stores 75 under the name energy. You can later update the same name or use it in another expression.',
                'example_code' => "energy = 75\nprint(energy)",
                'expected_output' => '75',
            ],
            [
                'title' => 'Operators: Add the reserves',
                'learning_objective' => 'Use arithmetic and comparison operators to calculate and check values.',
                'content' => 'Operators combine values or compare them. Arithmetic operators include + for addition, - for subtraction, * for multiplication, / for division, // for whole-number division, and % for a remainder. A comparison such as total >= 50 produces True or False. Store a calculation in a variable when you need to reuse it. Python follows normal operator precedence, so parentheses make the intended order clear.',
                'example_code' => "energy = 40\nreserve = 15\ntotal = energy + reserve\nprint(total)",
                'expected_output' => '55',
            ],
            [
                'title' => 'Conditionals: Check the door',
                'learning_objective' => 'Choose between actions with if, elif, and else.',
                'content' => 'A conditional lets a program choose what to do. Python evaluates the expression after if and runs its indented block when the result is True. Use elif to check another condition when earlier conditions were false, and else for the remaining case. Indentation defines each block, so keep its statements aligned. Use == to compare values; a single = assigns a value.',
                'example_code' => "energy = 75\nif energy >= 50:\n    print('OPEN')\nelse:\n    print('LOCKED')",
                'expected_output' => 'OPEN',
            ],
            [
                'title' => 'Loops: Charge the generator',
                'learning_objective' => 'Repeat work with for loops and track a changing value.',
                'content' => 'A loop repeats a block of code. Use a for loop when iterating over a sequence or a known range of values. range(3) produces 0, 1, and 2, so the loop body runs three times. The loop variable changes for each item. Indentation marks the repeated block. Keep updates inside the loop and print or return the final result after the loop ends.',
                'example_code' => "charge = 0\nfor _ in range(3):\n    charge += 1\nprint(charge)",
                'expected_output' => '3',
            ],
            [
                'title' => 'Functions: Activate the machine',
                'learning_objective' => 'Define reusable functions with parameters and return values.',
                'content' => 'A function packages a task so it can be called by name. Define one with def, followed by its name, parentheses, and a colon. Parameters let a caller provide values. Use return to send a result back; print only displays text and does not return a value. The indented body runs when the function is called, which helps avoid repeating the same instructions.',
                'example_code' => "def activate():\n    print('MACHINE ON')\n\nactivate()",
                'expected_output' => 'MACHINE ON',
            ],
        ];

        foreach ($lessons as $index => $lesson) {
            $chapter->lessons()->updateOrCreate(
                ['order_number' => $index + 1],
                [...$lesson, 'is_published' => true],
            );
        }

        Course::query()->updateOrCreate(
            ['slug' => 'javascript-fundamentals'],
            [
                'title' => 'JavaScript Fundamentals',
                'language' => 'javascript',
                'description' => 'Learn the building blocks behind interactive websites and modern web apps.',
                'difficulty' => 'beginner',
                'is_published' => false,
            ],
        );

        Course::query()->updateOrCreate(
            ['slug' => 'html-css-fundamentals'],
            [
                'title' => 'HTML & CSS Fundamentals',
                'language' => 'html-css',
                'description' => 'Understand page structure and styling as you shape your first web pages.',
                'difficulty' => 'beginner',
                'is_published' => false,
            ],
        );
    }
}
