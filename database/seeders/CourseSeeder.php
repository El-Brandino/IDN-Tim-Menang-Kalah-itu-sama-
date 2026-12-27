<?php

namespace Database\Seeders;

use App\Models\Course;
use Illuminate\Database\Seeder;

class CourseSeeder extends Seeder
{
    public function run(): void
    {
        $babySteps = Course::query()->updateOrCreate(
            ['slug' => 'baby-steps'],
            [
                'title' => 'Baby Steps',
                'language' => 'python',
                'description' => 'Learn the fundamentals of Python: syntax, variables, and your first programs — one small puzzle at a time.',
                'difficulty' => 'beginner',
                'thumbnail' => '/images/courses/baby-steps.png',
                'is_published' => true,
            ],
        );

        $chapters = [
            [
                'title' => 'First Contact',
                'description' => 'Meet Python and write your first lines of code.',
                'lessons' => [
                    [
                        'title' => 'What is Python?',
                        'learning_objective' => 'Explain what a program is and run your first statement.',
                        'content' => 'Python is a programming language used to tell a computer what to do. A program is a list of instructions that Python runs from top to bottom: it reads each line, does what the line says, and moves on to the next one. The print() function displays a value on the screen, and it is how most programs show their results. You will use print() in almost every lesson of this world, so let it become familiar.',
                        'example_code' => "print('Hello from Python')",
                        'expected_output' => 'Hello from Python',
                    ],
                    [
                        'title' => 'Hello, World!',
                        'learning_objective' => 'Write and run the classic first program.',
                        'content' => 'The traditional first program prints Hello, World! — it proves your environment works and gives you your first taste of real code. Text values are called strings and are wrapped in quotes, either single or double. print() takes the string, writes it to the screen, and moves to a new line. Run the example, then change the message to greet yourself by name: small edits like this are how you learn.',
                        'example_code' => "print('Hello, World!')",
                        'expected_output' => 'Hello, World!',
                    ],
                    [
                        'title' => 'Comments and Syntax',
                        'learning_objective' => 'Use comments and indentation to keep programs readable.',
                        'content' => 'A comment is a note for humans that Python ignores; it starts with #. Python also uses indentation — spaces at the start of a line — to group statements into blocks, which is how if, loops, and function bodies are defined. A missing colon or a misaligned indent produces a SyntaxError or IndentationError. From your first lesson, read error messages as hints that point at the exact line to fix, not as failures.',
                        'example_code' => "# Greet the explorer\nprint('Ready')",
                        'expected_output' => 'Ready',
                    ],
                ],
            ],
            [
                'title' => 'Understanding Variables',
                'description' => 'Store, calculate, and format values with names.',
                'lessons' => [
                    [
                        'title' => 'Variables',
                        'learning_objective' => 'Create and update named values with assignment.',
                        'content' => 'A variable is a name that points to a value. The assignment operator = stores a value under that name: energy = 75. Later, writing energy reads the stored value, so you can update it or reuse it on other lines. Good names describe what the value means, which makes programs readable months later. Python creates the variable the first time you assign to it — there is no declaration step to remember.',
                        'example_code' => "energy = 75\nprint(energy)",
                        'expected_output' => '75',
                    ],
                    [
                        'title' => 'Data Types',
                        'learning_objective' => 'Recognise int, float, str, and bool values.',
                        'content' => 'Every value has a type. int is a whole number like 75, float is a decimal like 1.5, str is text in quotes like Explorer, and bool is True or False. Types decide which operations work: you can add two numbers, but mixing text and numbers raises a TypeError unless you convert first. Use type(value) to ask Python what a value is — it is the quickest way to debug a surprising result.',
                        'example_code' => "level = 3\nname = 'Nova'\nalive = True\nprint(type(level))",
                        'expected_output' => "<class 'int'>",
                    ],
                    [
                        'title' => 'Numbers and Operators',
                        'learning_objective' => 'Combine values with arithmetic and assignment operators.',
                        'content' => 'Arithmetic operators (+ - * / // % **) combine numbers. Division with / always returns a float, // drops the remainder, % gives the remainder, and ** raises a number to a power. Compound assignment updates a variable in place: distance += 3 adds 3 to the current value. Python evaluates operators in a fixed order, so use parentheses whenever the intended grouping is not obvious.',
                        'example_code' => "distance = 4\ndistance += 3\nprint(distance * 2)",
                        'expected_output' => '14',
                    ],
                    [
                        'title' => 'Strings',
                        'learning_objective' => 'Join and format text with concatenation and f-strings.',
                        'content' => 'Strings are sequences of characters wrapped in quotes. Join them with + (concatenation), repeat them with *, and embed live values with an f-string: prefix the quote with f and place variables inside curly braces, for example f\'Level {level}\'. f-strings keep messages readable while the values underneath change, and you will use them constantly for character introductions and status lines.',
                        'example_code' => "name = 'Nova'\nlevel = 3\nprint(f'{name} reached level {level}')",
                        'expected_output' => 'Nova reached level 3',
                    ],
                ],
            ],
            [
                'title' => 'Putting It Together',
                'description' => 'Mix types and solve small multi-step problems.',
                'lessons' => [
                    [
                        'title' => 'Combining Expressions',
                        'learning_objective' => 'Build expressions that mix variables and operators.',
                        'content' => 'An expression is a value plus the operators that combine it — energy + reserve, or (a + b) * 2. Expressions can be nested, and Python resolves them using operator precedence: parentheses first, then powers, then multiplication and division, then addition and subtraction. Store an expression in a variable when you need its result again. Combining simple pieces into one clear expression is the core of every program you will write.',
                        'example_code' => "energy = 40\nreserve = 15\ntotal = energy + reserve\nprint(total)",
                        'expected_output' => '55',
                    ],
                    [
                        'title' => 'Type Conversion',
                        'learning_objective' => 'Convert between text and numbers with int(), float(), and str().',
                        'content' => 'Values read from input() arrive as strings, so arithmetic on them needs a conversion first. int(\'75\') turns text into a whole number, float(\'1.5\') into a decimal, and str(75) turns a number back into text for printing. A conversion fails with ValueError when the text is not a valid number, so always convert to the type your calculation actually needs and check the message when it fails.',
                        'example_code' => "age_text = '12'\nage = int(age_text)\nprint(age + 1)",
                        'expected_output' => '13',
                    ],
                    [
                        'title' => 'Basic Problem Solving',
                        'learning_objective' => 'Break a small problem into steps and solve it with code.',
                        'content' => 'Real problems are solved in order: understand the input and the desired output, break the task into small steps, write those steps as lines of code, then run and adjust. Debugging is part of programming rather than a sign of failure — read the traceback, find the line it names, and inspect the value there with print(). This lesson combines variables, conversion, and expressions in one small puzzle.',
                        'example_code' => "treasure = '40'\ntotal = int(treasure) * 2\nprint(total)",
                        'expected_output' => '80',
                    ],
                ],
            ],
        ];

        foreach ($chapters as $chapterIndex => $chapter) {
            $chapterModel = $babySteps->chapters()->updateOrCreate(
                ['order_number' => $chapterIndex + 1],
                [
                    'title' => $chapter['title'],
                    'description' => $chapter['description'],
                    'is_published' => true,
                ],
            );

            foreach ($chapter['lessons'] as $lessonIndex => $lesson) {
                $chapterModel->lessons()->updateOrCreate(
                    ['order_number' => $lessonIndex + 1],
                    [...$lesson, 'is_published' => true],
                );
            }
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
