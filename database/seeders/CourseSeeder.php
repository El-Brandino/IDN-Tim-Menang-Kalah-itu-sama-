<?php

namespace Database\Seeders;

use App\Models\Challenge;
use App\Models\Chapter;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\Submission;
use App\Models\UserChallengeProgress;
use App\Models\UserCourseProgress;
use App\Models\UserLessonProgress;
use Illuminate\Database\Seeder;

class CourseSeeder extends Seeder
{
    public function run(): void
    {
        $python = Course::query()->updateOrCreate(
            ['slug' => 'python'],
            [
                'title' => 'Python',
                'language' => 'python',
                'description' => 'Learn Python from the ground up: syntax, variables, decisions, and loops, one small puzzle at a time.',
                'difficulty' => 'beginner',
                'thumbnail' => '/images/courses/python.png',
                'is_published' => true,
                'archived_at' => null,
            ],
        );

        $chapters = [
            [
                'title' => 'Baby Steps',
                'description' => 'Learn the fundamentals of Python: syntax, variables, and your first programs.',
                'lessons' => [
                    [
                        'title' => 'What is Python?',
                        'learning_objective' => 'Use print() to display the message Python is ready.',
                        'hint' => 'A program follows the instruction inside print(). Choose a short message of your own.',
                        'content' => 'Python is a programming language used to tell a computer what to do. A program is a list of instructions that Python runs from top to bottom: it reads each line, does what the line says, and moves on to the next one. The print() function displays a value on the screen, and it is how most programs show their results. You will use print() in almost every lesson of this world, so let it become familiar.',
                        'example_code' => "print('Hello from Python')",
                        'expected_output' => 'Python is ready',
                    ],
                    [
                        'title' => 'Hello, World!',
                        'learning_objective' => 'Write a print() call that displays Welcome, coder!',
                        'hint' => 'Text inside quotes is a string. Keep the punctuation inside the quotes.',
                        'content' => 'The traditional first program prints Hello, World! It proves your environment works and gives you your first taste of real code. Text values are called strings and are wrapped in quotes, either single or double. print() takes the string, writes it to the screen, and moves to a new line. Run the example, then change the message to greet yourself by name: small edits like this are how you learn.',
                        'example_code' => "print('Hello, World!')",
                        'expected_output' => 'Welcome, coder!',
                    ],
                    [
                        'title' => 'Comments and Syntax',
                        'learning_objective' => 'Add a comment, then print Syntax is clear.',
                        'hint' => 'A comment starts with #. The message should be different from the example.',
                        'content' => 'A comment is a note for humans that Python ignores; it starts with #. Python also uses indentation, spaces at the start of a line, to group statements into blocks, which is how if, loops, and function bodies are defined. A missing colon or a misaligned indent produces a SyntaxError or IndentationError. From your first lesson, read error messages as hints that point at the exact line to fix, not as failures.',
                        'example_code' => "# Greet the explorer\nprint('Ready')",
                        'expected_output' => 'Syntax is clear',
                    ],
                    [
                        'title' => 'Variables',
                        'learning_objective' => 'Store 42 in a variable named answer and print it.',
                        'hint' => 'Assign the requested number to a descriptive variable, then print the variable name.',
                        'content' => 'A variable is a name that points to a value. The assignment operator = stores a value under that name: energy = 75. Later, writing energy reads the stored value, so you can update it or reuse it on other lines. Good names describe what the value means, which makes programs readable months later. Python creates the variable the first time you assign to it; there is no declaration step to remember.',
                        'example_code' => "energy = 75\nprint(energy)",
                        'expected_output' => '42',
                    ],
                    [
                        'title' => 'Data Types',
                        'learning_objective' => 'Create a text value and print its type with type().',
                        'hint' => 'type() reports the kind of value it receives. Try it with text instead of a whole number.',
                        'content' => 'Every value has a type. int is a whole number like 75, float is a decimal like 1.5, str is text in quotes like Explorer, and bool is True or False. Types decide which operations work: you can add two numbers, but mixing text and numbers raises a TypeError unless you convert first. Use type(value) to ask Python what a value is; it is the quickest way to debug a surprising result.',
                        'example_code' => "level = 3\nname = 'Nova'\nalive = True\nprint(type(level))",
                        'expected_output' => "<class 'str'>",
                    ],
                    [
                        'title' => 'Numbers and Operators',
                        'learning_objective' => 'Start with 6, add 5 using +=, then print the value times 2.',
                        'hint' => 'Update a starting value with an arithmetic operator, then calculate the requested result.',
                        'content' => 'Arithmetic operators (+ - * / // % **) combine numbers. Division with / always returns a float, // drops the remainder, % gives the remainder, and ** raises a number to a power. Compound assignment updates a variable in place: distance += 3 adds 3 to the current value. Python evaluates operators in a fixed order, so use parentheses whenever the intended grouping is not obvious.',
                        'example_code' => "distance = 4\ndistance += 3\nprint(distance * 2)",
                        'expected_output' => '22',
                    ],
                    [
                        'title' => 'Strings',
                        'learning_objective' => 'Use an f-string to print Nova has 5 stars.',
                        'hint' => 'Put f before the opening quote and place variable names inside curly braces.',
                        'content' => "Strings are sequences of characters wrapped in quotes. Join them with + (concatenation), repeat them with *, and embed live values with an f-string: prefix the quote with f and place variables inside curly braces, for example f'Level {level}'. f-strings keep messages readable while the values underneath change, and you will use them constantly for character introductions and status lines.",
                        'example_code' => "name = 'Nova'\nlevel = 3\nprint(f'{name} reached level {level}')",
                        'expected_output' => 'Nova has 5 stars',
                    ],
                    [
                        'title' => 'Combining Expressions',
                        'hint' => 'Store each part in a variable, combine the values, and print the calculated result.',
                        'content' => 'An expression is a value plus the operators that combine it, such as energy + reserve or (a + b) * 2. Expressions can be nested, and Python resolves them using operator precedence: parentheses first, then powers, then multiplication and division, then addition and subtraction. Store an expression in a variable when you need its result again. Combining simple pieces into one clear expression is the core of every program you will write.',
                        'example_code' => null,
                        'expected_output' => '27',
                        'learning_objective' => 'Combine 19 and 8 in an expression, then print the result.',
                    ],
                    [
                        'title' => 'Type Conversion',
                        'learning_objective' => 'Convert the text 12 to a number, add 5, and print the result.',
                        'hint' => 'Values written as digits inside quotes are still text. Convert before adding.',
                        'content' => "Values read from input() arrive as strings, so arithmetic on them needs a conversion first. int('75') turns text into a whole number, float('1.5') into a decimal, and str(75) turns a number back into text for printing. A conversion fails with ValueError when the text is not a valid number, so always convert to the type your calculation actually needs and check the message when it fails.",
                        'example_code' => "age_text = '12'\nage = int(age_text)\nprint(age + 1)",
                        'expected_output' => '17',
                    ],
                    [
                        'title' => 'Basic Problem Solving',
                        'learning_objective' => 'Convert the text 45 to a number, double it, and print the total.',
                        'hint' => 'Convert the text first, then multiply the number by the requested amount.',
                        'content' => 'Real problems are solved in order: understand the input and the desired output, break the task into small steps, write those steps as lines of code, then run and adjust. Debugging is part of programming rather than a sign of failure; read the traceback, find the line it names, and inspect the value there with print(). This lesson combines variables, conversion, and expressions in one small puzzle.',
                        'example_code' => "treasure = '40'\ntotal = int(treasure) * 2\nprint(total)",
                        'expected_output' => '90',
                    ],
                ],
            ],
            [
                'title' => 'First Commands',
                'description' => 'Control a program by calling functions in the right sequence.',
                'lessons' => [
                    [
                        'title' => 'Built-in Functions',
                        'learning_objective' => 'Use len() to print how many characters are in Python.',
                        'hint' => 'A function call has a name followed by parentheses. Put the value to measure inside them.',
                        'content' => 'A function is a reusable command you run by writing its name followed by parentheses. Python ships with built-in functions such as print() to display a value, len() to measure text, and type() to report a value kind. The values you pass inside the parentheses are arguments. Calling a function is one line of code that does a specific job for you, which keeps programs short and readable.',
                        'example_code' => "name = 'Nova'\nprint(len(name))",
                        'expected_output' => '6',
                    ],
                    [
                        'title' => 'First Movement',
                        'learning_objective' => 'Move the tank to the flag without touching a wall.',
                        'hint' => 'The tank starts facing right. Follow the open lower row, then turn left to reach the flag.',
                        'content' => 'The tank on the board is driven by three calls: tank.move() drives it one cell forward in the direction it faces, while tank.turn_left() and tank.turn_right() rotate it a quarter turn on the spot. Each call does one job, and Python runs your calls from top to bottom, so the order you write them is the order they happen. The parentheses are what make the call happen: tank.move without them is only a reference to the function and moves nothing. When a wall or the edge of the board stands in front of the tank, move() leaves it where it is and counts a bump, so turn before you drive into trouble.',
                        'example_code' => "tank.move()      # one step forward\ntank.turn_left() # spin a quarter turn\ntank.move()      # one more step",
                        'expected_output' => null,
                        'game_config' => [
                            'mode' => 'grid',
                            'width' => 3,
                            'height' => 2,
                            'start' => [0, 1],
                            'facing' => 0,
                            'walls' => [[0, 0], [1, 0]],
                            'goal' => [2, 0],
                            'require_no_bumps' => true,
                        ],
                    ],
                    [
                        'title' => 'Movement Sequences',
                        'learning_objective' => 'Drive the tank to the flag by writing one command per line, in order.',
                        'hint' => 'Python runs your lines from top to bottom. Plan every step before you write the first line.',
                        'content' => 'Programs run from top to bottom, one line at a time; this is called sequential execution. Each tank command runs only after the previous line finishes, so the order of your calls decides the path the tank takes. Write one command per line, in the exact order the route needs. When the tank stops somewhere unexpected, check the sequence first: reordering two lines often explains the whole problem.',
                        'example_code' => "tank.move()      # step one\ntank.move()      # step two\ntank.turn_left() # then turn\ntank.move()      # final step",
                        'expected_output' => null,
                        'game_config' => [
                            'mode' => 'grid',
                            'width' => 4,
                            'height' => 2,
                            'start' => [0, 1],
                            'facing' => 0,
                            'walls' => [[1, 0], [2, 0]],
                            'goal' => [3, 0],
                            'require_no_bumps' => true,
                        ],
                    ],
                    [
                        'title' => 'Directions',
                        'learning_objective' => 'Reach the flag by choosing the right turns at each corner of the L-shaped route.',
                        'hint' => 'turn_left() and turn_right() rotate the tank on its spot without moving it. Turn first, then drive.',
                        'content' => 'The same command can mean different jobs depending on the situation: tank.move() always drives forward, but which direction forward means depends on where the tank faces. tank.turn_left() and tank.turn_right() rotate it a quarter turn on the spot without moving it, so the move that follows a turn goes somewhere new. Choosing the right turn at each corner is how you steer a route without ever bumping a wall.',
                        'example_code' => "tank.move()\ntank.turn_left()\ntank.move()\ntank.turn_right()\ntank.move()",
                        'expected_output' => null,
                        'game_config' => [
                            'mode' => 'grid',
                            'width' => 4,
                            'height' => 3,
                            'start' => [0, 2],
                            'facing' => 0,
                            'walls' => [[1, 0], [1, 1]],
                            'goal' => [3, 0],
                            'require_no_bumps' => true,
                        ],
                    ],
                    [
                        'title' => 'Coordinates',
                        'learning_objective' => 'Collect the far flag by tracking the row and column the tank travels through.',
                        'hint' => 'Count columns from the left starting at 0 and rows from the top starting at 0. Turn as few times as the route allows.',
                        'content' => 'Every cell on the board has an address: a column number counted from the left and a row number counted from the top, both starting at 0. The flag sits at a known address, and the tank starts at another, so planning a route is comparing two addresses: how many columns apart, how many rows apart. Keeping the coordinates in your head (or on paper) keeps a long route from becoming guesswork.',
                        'example_code' => "tank.move()\ntank.move()\ntank.turn_left()\ntank.move()\ntank.move()",
                        'expected_output' => null,
                        'game_config' => [
                            'mode' => 'grid',
                            'width' => 5,
                            'height' => 3,
                            'start' => [0, 2],
                            'facing' => 0,
                            'walls' => [[2, 0], [2, 1]],
                            'goal' => [4, 0],
                            'require_no_bumps' => true,
                        ],
                    ],
                    [
                        'title' => 'Final Challenge',
                        'learning_objective' => 'Plan and drive the full route to the flag in one clean run.',
                        'hint' => 'Plan the route on paper first, write one command per step, then run the program and compare the path with your plan.',
                        'content' => 'This challenge brings the world together: several commands, each with its own job, executed in order. Plan the sequence on paper first, write one line per action, then run the program and watch the tank follow it. When the path matches your plan, you have commanded the program exactly as intended.',
                        'example_code' => "tank.move()\ntank.turn_left()\ntank.move()\ntank.move()",
                        'expected_output' => null,
                        'game_config' => [
                            'mode' => 'grid',
                            'width' => 4,
                            'height' => 4,
                            'start' => [0, 3],
                            'facing' => 0,
                            'walls' => [[0, 0], [1, 2], [2, 2]],
                            'goal' => [3, 0],
                            'require_no_bumps' => true,
                        ],
                    ],
                ],
            ],
            [
                'title' => 'Making Decisions',
                'description' => 'Make your programs respond to different situations with conditions.',
                'lessons' => [
                    [
                        'title' => 'True or False',
                        'learning_objective' => 'Print whether the text tank has more than 5 characters.',
                        'hint' => 'A comparison evaluates to True or False. Print that result directly.',
                        'content' => 'Booleans are the values True and False, and they are what conditions are made of. Many expressions produce a boolean directly: comparing two values with > or == asks a question that answers True or False, such as len(name) > 4 asking whether the text is longer than four characters. Every decision in your future programs starts with a value like this.',
                        'example_code' => "ready = len('Nova') > 2\nprint(ready)",
                        'expected_output' => 'False',
                    ],
                    [
                        'title' => 'Comparisons',
                        'learning_objective' => 'Print whether score 42 is at least 50.',
                        'hint' => 'Choose the comparison operator that matches the relationship in the task.',
                        'content' => 'Comparison operators compare two values and return a boolean: == equal, != not equal, > greater, < smaller, and >= or <= for the inclusive versions. Comparisons work on numbers and text, and text compares alphabetically. Beware the classic trap: = assigns a value while == asks a question.',
                        'example_code' => "score = 80\nprint(score >= 50)",
                        'expected_output' => 'False',
                    ],
                    [
                        'title' => 'Logical Operators',
                        'learning_objective' => 'Print the result of True and False, or False.',
                        'hint' => 'Evaluate each part first. and needs both conditions true; or needs at least one.',
                        'content' => 'and, or, and not combine conditions. and requires both sides to be True, or needs only one, and not flips a boolean. Chain them to express complex rules in a single readable line, and use parentheses whenever the intent could be ambiguous.',
                        'example_code' => "has_key = True\nhas_map = False\nprint(has_key and not has_map)",
                        'expected_output' => 'False',
                    ],
                    [
                        'title' => 'If Statements',
                        'learning_objective' => 'When energy is 25, print ACCESS if it is at least 10.',
                        'hint' => 'Put a colon after the condition, then indent the print() call under the if.',
                        'content' => 'An if statement runs its indented block only when the condition after it is True. The colon starts the block and indentation defines it. If the condition is False, the block is skipped entirely. A condition guarding a block is how programs stop being linear and start responding to data.',
                        'example_code' => "energy = 75\nif energy >= 50:\n    print('OPEN')",
                        'expected_output' => 'ACCESS',
                    ],
                    [
                        'title' => 'Else and Elif',
                        'learning_objective' => 'For energy 20, print FULL at 90+, READY at 50+, otherwise LOW.',
                        'hint' => 'Python checks branches in order and runs only the first condition that is true.',
                        'content' => 'else covers every case the if did not take, and elif (else if) checks another condition in between. Order matters: Python checks from top to bottom and stops at the first True branch, so put the most specific conditions first and leave else as the final fallback.',
                        'example_code' => "energy = 80\nif energy >= 90:\n    print('FULL')\nelif energy >= 50:\n    print('READY')\nelse:\n    print('LOCKED')",
                        'expected_output' => 'LOW',
                    ],
                    [
                        'title' => 'Nested Conditions',
                        'learning_objective' => 'If the player has a key and the door is unlocked, print OPEN.',
                        'hint' => 'Indent the inner if one level farther. Its print() belongs inside both conditions.',
                        'content' => 'An if can live inside another if block when a decision depends on a previous one. Each level adds indentation. Nest only as deep as the problem needs; deeply nested code gets hard to read, and later you will learn flatter alternatives such as combining conditions with and.',
                        'example_code' => "has_key = True\ndoor_locked = True\nif has_key:\n    if door_locked:\n        print('LOCKED')",
                        'expected_output' => 'OPEN',
                    ],
                    [
                        'title' => 'Final Challenge',
                        'learning_objective' => 'When the path is clear, print GO; otherwise print TURN.',
                        'hint' => 'Use a boolean condition to choose between two messages. Only one branch should run.',
                        'content' => 'Navigate with everything at once: compare values, combine them with logical operators, and choose between routes with if, elif, and else. Write the decision first in plain words, then translate each part into a condition. Test every branch by changing the input until you have seen each route taken.',
                        'example_code' => "path_clear = False\nif path_clear:\n    print('GO')\nelif not path_clear:\n    print('TURN')",
                        'expected_output' => 'GO',
                    ],
                ],
            ],
            [
                'title' => 'Repetition',
                'description' => 'Automate repetitive work with while and for loops.',
                'lessons' => [
                    [
                        'title' => 'Introduction to Loops',
                        'learning_objective' => 'Drive the tank to the flag with one loop instead of repeated lines.',
                        'hint' => 'Put tank.move() inside a for loop over range(3). One line replaces three identical commands.',
                        'content' => 'Loops repeat a block of code without copying lines. Whenever the same command must run several times, a loop says how many times instead of repeating yourself. A for loop over range(3) runs its indented block three times, so one tank.move() line drives the tank three tiles. Repetition done by the program is easier to change: edit one number and every repetition updates.',
                        'example_code' => "for _ in range(3):\n    tank.move()\ntank.turn_left()",
                        'expected_output' => null,
                        'game_config' => [
                            'mode' => 'grid',
                            'width' => 4,
                            'height' => 2,
                            'start' => [0, 1],
                            'facing' => 0,
                            'walls' => [[1, 0], [2, 0]],
                            'goal' => [3, 1],
                            'require_no_bumps' => true,
                        ],
                    ],
                    [
                        'title' => 'While Loops',
                        'learning_objective' => 'Drive the tank to the far flag with a while loop that counts its own steps.',
                        'hint' => 'Give the tank a step counter before the loop, increase it inside, and keep going while it is still below the number of tiles.',
                        'content' => 'A while loop repeats as long as its condition stays True. Because the condition is re-checked every pass, something inside the block must eventually change it, or the loop runs forever. Counting steps is the classic shape: start a counter at 0, move once per pass, and add 1 each time, so the loop stops after the exact number of tiles.',
                        'example_code' => "steps = 0\nwhile steps < 3:\n    tank.move()\n    steps += 1\ntank.turn_left()\ntank.move()",
                        'expected_output' => null,
                        'game_config' => [
                            'mode' => 'grid',
                            'width' => 4,
                            'height' => 3,
                            'start' => [0, 2],
                            'facing' => 0,
                            'walls' => [[1, 1], [2, 1]],
                            'goal' => [3, 0],
                            'require_no_bumps' => true,
                        ],
                    ],
                    [
                        'title' => 'For Loops',
                        'learning_objective' => 'Use a for loop to drive the tank around the corner and onto the flag.',
                        'hint' => 'The loop variable counts the passes. Use two loops in a row if the route needs different repetition counts.',
                        'content' => 'A for loop walks through a sequence one item at a time, running the block for each item. It is the safest loop because it always ends when the sequence does. Two different corridor lengths need two loops: one for the straight part of the route, one for the turn, each with its own repetition count.',
                        'example_code' => "for _ in range(2):\n    tank.move()\ntank.turn_left()\nfor _ in range(3):\n    tank.move()",
                        'expected_output' => null,
                        'game_config' => [
                            'mode' => 'grid',
                            'width' => 5,
                            'height' => 3,
                            'start' => [0, 2],
                            'facing' => 0,
                            'walls' => [[1, 1], [2, 1]],
                            'goal' => [4, 0],
                            'require_no_bumps' => true,
                        ],
                    ],
                    [
                        'title' => 'Range',
                        'learning_objective' => 'Use range() with a start and a step to drive the exact route to the flag.',
                        'hint' => 'range(2) runs the block twice. Two ranges with different lengths cover a route with two different straight sections.',
                        'content' => 'range(stop) generates whole numbers from 0 up to, but not including, stop, so range(3) repeats a block exactly three times. The loop variable receives each number if you need it, and range(2, 8, 2) shows the fuller form with a start and a step. Pair range() with for to repeat a command an exact number of times, which is exactly what driving a set number of tiles needs.',
                        'example_code' => "for tile in range(3):\n    tank.move()\ntank.turn_left()\nfor tile in range(2):\n    tank.move()",
                        'expected_output' => null,
                        'game_config' => [
                            'mode' => 'grid',
                            'width' => 5,
                            'height' => 2,
                            'start' => [0, 1],
                            'facing' => 0,
                            'walls' => [[1, 0], [2, 0]],
                            'goal' => [4, 0],
                            'require_no_bumps' => true,
                        ],
                    ],
                    [
                        'title' => 'Break and Continue',
                        'learning_objective' => 'Skip 1 and stop before 3 so the loop prints 0 and 2.',
                        'hint' => 'continue skips the current pass; break ends the loop. Place each inside the loop body.',
                        'content' => 'break leaves the loop immediately; continue skips the rest of the current pass and starts the next one. Both give you fine control: stop when an objective is reached with break, skip obstacles with continue. Use them sparingly, because a loop full of skips is hard to follow.',
                        'example_code' => "for step in range(5):\n    if step == 2:\n        continue\n    if step == 4:\n        break\n    print(step)",
                        'expected_output' => "0\n2",
                    ],
                    [
                        'title' => 'Nested Loops',
                        'learning_objective' => 'Use nested loops to print the four coordinates in a 2 by 2 grid.',
                        'hint' => 'The inner loop completes for every outer loop pass. Use both counters in the message.',
                        'content' => 'One loop inside another runs the inner loop completely for every pass of the outer loop. Together they naturally walk a grid: the outer loop moves through rows, the inner through columns. Keep the indentation clear, because the inner block runs far more often than the outer one.',
                        'example_code' => "for row in range(2):\n    for column in range(3):\n        print(f'{row},{column}')",
                        'expected_output' => "0,0\n0,1\n1,0\n1,1",
                    ],
                    [
                        'title' => 'Final Challenge',
                        'learning_objective' => 'Combine loops and turns to drive the tank across the whole board to the flag.',
                        'hint' => 'Plan the route as straight sections separated by turns. Write one loop per straight section, and a turn line between them.',
                        'content' => 'Bring repetition and driving together: plan the route as straight sections, write one loop per section, and put the turns between them. Count the repetitions each section needs, pick the loop that says that number most clearly, and run the program to watch the tank follow your plan.',
                        'example_code' => "for _ in range(2):\n    tank.move()\ntank.turn_left()\nfor _ in range(3):\n    tank.move()\ntank.turn_right()\ntank.move()",
                        'expected_output' => null,
                        'game_config' => [
                            'mode' => 'grid',
                            'width' => 5,
                            'height' => 4,
                            'start' => [0, 3],
                            'facing' => 0,
                            'walls' => [[0, 0], [1, 1], [2, 1]],
                            'goal' => [4, 0],
                            'require_no_bumps' => true,
                        ],
                    ],
                ],
            ],
        ];

        $this->reconcileCurriculum($python, $chapters);
        $this->removeOrArchiveLegacyCourses($python);
    }

    /**
     * Sync the seeded Python chapters and lessons by stable order numbers, unpublishing
     * anything that is no longer part of the curriculum so progress is never deleted.
     *
     * @param  array<int, array{title: string, description: string, lessons: array<int, array<string, string>>}>  $chapters
     */
    private function reconcileCurriculum(Course $course, array $chapters): void
    {
        $chapterOrders = [];

        foreach ($chapters as $chapterIndex => $chapter) {
            $chapterOrder = $chapterIndex + 1;
            $chapterOrders[] = $chapterOrder;

            $chapterModel = $course->chapters()->updateOrCreate(
                ['order_number' => $chapterOrder],
                [
                    'title' => $chapter['title'],
                    'description' => $chapter['description'],
                    'is_published' => true,
                ],
            );

            $lessonOrders = [];

            foreach ($chapter['lessons'] as $lessonIndex => $lesson) {
                $lessonOrder = $lessonIndex + 1;
                $lessonOrders[] = $lessonOrder;

                $chapterModel->lessons()->updateOrCreate(
                    ['order_number' => $lessonOrder],
                    [...$lesson, 'is_published' => true],
                );
            }

            $this->unpublishLessons(
                $chapterModel->lessons()->whereNotIn('order_number', $lessonOrders)->pluck('id')->all(),
            );
        }

        $staleChapterIds = $course->chapters()
            ->whereNotIn('order_number', $chapterOrders)
            ->pluck('id')
            ->all();

        if ($staleChapterIds === []) {
            return;
        }

        Chapter::query()->whereIn('id', $staleChapterIds)->update(['is_published' => false]);
        $this->unpublishLessons(
            Lesson::query()->whereIn('chapter_id', $staleChapterIds)->pluck('id')->all(),
        );
    }

    /** @param array<int, int> $lessonIds */
    private function unpublishLessons(array $lessonIds): void
    {
        if ($lessonIds === []) {
            return;
        }

        Lesson::query()->whereIn('id', $lessonIds)->update(['is_published' => false]);
        Challenge::query()->whereIn('lesson_id', $lessonIds)->update(['is_published' => false]);
    }

    /**
     * QuestLine only ships the Python curriculum. Legacy courses are deleted only when
     * no learner has progress or submissions tied to them; otherwise they are archived
     * and unpublished so the data remains intact but hidden from learners.
     */
    private function removeOrArchiveLegacyCourses(Course $python): void
    {
        Course::query()
            ->whereKeyNot($python->getKey())
            ->get()
            ->each(function (Course $course): void {
                if ($this->hasLearnerData($course)) {
                    $this->archiveCourse($course);

                    return;
                }

                $course->delete();
            });
    }

    private function hasLearnerData(Course $course): bool
    {
        if (UserCourseProgress::query()->where('course_id', $course->getKey())->exists()) {
            return true;
        }

        $lessonIds = Lesson::query()
            ->whereIn('chapter_id', Chapter::query()->where('course_id', $course->getKey())->select('id'))
            ->pluck('id');

        if ($lessonIds->isEmpty()) {
            return false;
        }

        if (UserLessonProgress::query()->whereIn('lesson_id', $lessonIds)->exists()) {
            return true;
        }

        $challengeIds = Challenge::query()->whereIn('lesson_id', $lessonIds)->pluck('id');

        if ($challengeIds->isEmpty()) {
            return false;
        }

        return UserChallengeProgress::query()->whereIn('challenge_id', $challengeIds)->exists()
            || Submission::query()->whereIn('challenge_id', $challengeIds)->exists();
    }

    private function archiveCourse(Course $course): void
    {
        $course->forceFill([
            'is_published' => false,
            'archived_at' => $course->archived_at ?? now(),
        ])->save();

        $chapterIds = Chapter::query()->where('course_id', $course->getKey())->pluck('id');

        if ($chapterIds->isEmpty()) {
            return;
        }

        Chapter::query()->whereIn('id', $chapterIds)->update(['is_published' => false]);

        $lessonIds = Lesson::query()->whereIn('chapter_id', $chapterIds)->pluck('id');

        if ($lessonIds->isEmpty()) {
            return;
        }

        Lesson::query()->whereIn('id', $lessonIds)->update(['is_published' => false]);
        Challenge::query()->whereIn('lesson_id', $lessonIds)->update(['is_published' => false]);
    }
}
