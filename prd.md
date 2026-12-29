# QuestLine --- Product Requirements Document (PRD)

**Document version:** 1.0\
**Status:** MVP specification\
**Product name:** QuestLine\
**Product type:** Gamified coding-learning web application\
**Primary audience:** Beginner programmers\
**Core interaction:** Real Coding Puzzle --- learners write and run
actual code to solve interactive challenges.

------------------------------------------------------------------------

## 1. Product Overview

QuestLine is a web-based learning platform that teaches programming
through short lessons and interactive coding puzzles. Learners select a
programming course, study a concept, then apply it by writing code that
changes the state of an on-screen puzzle.

The product should feel like one cohesive learning application. Its
visual direction is a compact, dark, minimal interface with restrained
yellow accents. Avoid turning the dashboard into a crowded game lobby or
making the gameplay screen look like a visually unrelated arcade game.

### Product promise

**Learn a concept. Write real code. Solve the quest.**

### Problem

Beginners can find it difficult to connect programming theory with
practical use. Passive reading and multiple-choice quizzes do not always
help them understand how code behaves.

### Proposed solution

QuestLine connects each lesson to a small, focused coding challenge.
Learners write code in an editor, run it, receive understandable
feedback, and see the puzzle environment respond to the program.

------------------------------------------------------------------------

## 2. Goals and Non-Goals

### MVP goals

1.  Help beginners learn foundational programming concepts through
    practice.
2.  Provide a clear flow from course selection to lesson, puzzle,
    feedback, and progress.
3.  Let learners write and execute real code in a browser-based editor.
4.  Validate solutions using server-side test cases.
5.  Show immediate, understandable feedback when code succeeds or fails.
6.  Save course progress and award experience points for first-time
    completion.
7.  Establish a reusable course and challenge structure that can support
    multiple languages.

### Non-goals for the first MVP

-   Multiplayer gameplay or real-time collaboration.
-   Public leaderboards and social feeds.
-   AI-generated lessons or AI tutoring.
-   A large open-world game.
-   A full visual game engine.
-   Supporting every programming language from launch.
-   Complex character customization, inventory, or in-game economy.

------------------------------------------------------------------------

## 3. Target Users

### Primary persona: Beginner learner

-   Has little or no programming experience.
-   Needs simple explanations and guided examples.
-   May not understand compiler errors or debugging terminology.
-   Benefits from small challenges and progressive hints.
-   Uses a desktop or laptop browser for learning.

### UX principles for beginners

-   Explain one new concept at a time.
-   Keep instructions short and concrete.
-   Provide starter code where appropriate.
-   Explain errors in plain language.
-   Do not punish experimentation with loss of progress.
-   Make hints available without immediately revealing the full answer.
-   Keep the next action obvious on every screen.

------------------------------------------------------------------------

## 4. Product Scope and Learning Flow

### Main user journey

1.  User registers or logs in.
2.  User opens the dashboard.
3.  User selects a course.
4.  User opens a chapter and lesson.
5.  User reads the lesson and example.
6.  User starts the associated coding quest.
7.  User reads the mission and writes code.
8.  User runs the code.
9.  The system executes the code in an isolated execution environment.
10. The validation service checks the result against test cases.
11. The puzzle displays success or the learner receives feedback and can
    retry.
12. On first successful completion, the system awards XP and updates
    progress.
13. The next lesson or quest becomes available according to course
    rules.

### Navigation

Keep global navigation simple. Recommended primary destinations:

-   Dashboard
-   Courses
-   Achievements (may be deferred if needed)
-   Profile

The gameplay view should prioritize the mission, puzzle, editor, and
output. Avoid unnecessary dashboard navigation while a learner is
solving a quest.

------------------------------------------------------------------------

## 5. Visual and Design System Requirements

The supplied Figma reference is the visual source of truth for the
initial product direction. The reference shows a compact dark dashboard
and a split gameplay workspace. Preserve its overall layout and visual
restraint rather than introducing a new, elaborate RPG visual style.

### Visual direction

-   Dark, minimal, technical, and clean.
-   Compact information density with clear spacing.
-   Deep navy/near-black page background.
-   Dark blue-gray panels and subtle borders.
-   Yellow accent for primary actions, active states, and important
    highlights.
-   Muted text for supporting information.
-   Green for successful game states and positive feedback.
-   Avoid excessive gradients, glow effects, oversized illustrations,
    and decorative cards.

### Initial design tokens

These are proposed implementation tokens and may be tuned to match the
Figma reference precisely.

  Token                    Value       Usage
  ------------------------ ----------- ----------------------------------
  `color-bg`               `#080B12`   Main page background
  `color-surface`          `#111827`   Cards and panels
  `color-surface-raised`   `#172033`   Nested panels
  `color-border`           `#273449`   Dividers and borders
  `color-accent`           `#FACC15`   Primary action and active states
  `color-success`          `#4ADE80`   Accepted state
  `color-warning`          `#F59E0B`   Warnings
  `color-error`            `#EF4444`   Errors
  `color-text`             `#F8FAFC`   Primary text
  `color-muted`            `#94A3B8`   Secondary text

### Typography

-   UI and body: Inter or a similar readable sans-serif.
-   Headings: Inter or Space Grotesk.
-   Code: JetBrains Mono or another monospace font.

### Component principles

-   Use consistent panel radius, spacing, border, and button styles.
-   Primary buttons use the yellow accent with sufficient contrast.
-   Secondary buttons remain visually quiet.
-   Code editor and console use monospace text.
-   Success and error states must use both color and text/icon labels;
    do not rely on color alone.
-   Responsive layouts must remain usable on smaller screens. Desktop is
    the primary MVP target.

------------------------------------------------------------------------

## 6. Screen Requirements

### 6.1 Dashboard

Purpose: let a learner understand their current learning status and
continue quickly.

Recommended structure, aligned to the supplied reference:

-   Compact top navigation with QuestLine wordmark, primary navigation,
    and user profile.
-   Main heading such as "Your coding journey".
-   Main learning-path/course progress area.
-   A compact progress or stats panel.
-   A continue-learning or featured quest card.
-   A recent activity or next-step area, if it fits the reference
    layout.

Dashboard content:

-   Learner name or greeting.
-   Current course and current lesson.
-   Course progress.
-   XP and level.
-   Completed quest count or recent activity.

Requirements:

-   A clear "Continue learning" action.
-   Empty state for a new user with a "Choose a course" action.
-   Do not overload the dashboard with leaderboards, multiple charts, or
    unrelated widgets.

### 6.2 Course Catalog

Purpose: help learners choose a course.

Each course card should show:

-   Course name and language.
-   Short description.
-   Beginner level indicator.
-   Number of lessons or chapters.
-   Progress if already started.
-   Start or Continue action.

MVP course catalog may list multiple languages, but only courses marked
available should be fully playable. Do not present unfinished courses as
complete experiences.

### 6.3 Course Detail / Learning Path

Purpose: show the sequence of chapters and lessons.

Requirements:

-   Course title, description, language, and overall progress.
-   Ordered chapter/lesson list.
-   Clear completed, current, and locked states.
-   The next available lesson is visually identifiable.
-   Unlocking rules must be consistent and explained.

### 6.4 Lesson Page

Purpose: teach one concept before asking the learner to apply it.

Recommended sections:

1.  Lesson title and learning objective.
2.  Short explanation in beginner-friendly language.
3.  Syntax or concept breakdown.
4.  One or more examples with expected output.
5.  "Start quest" action.

Requirements:

-   Avoid long walls of text.
-   Explain unfamiliar terms.
-   Keep examples consistent with the selected course language.
-   Preserve lesson progress when navigating away.

### 6.5 Gameplay / Coding Puzzle

This is the core product experience.

Recommended desktop layout:

-   Top bar: QuestLine mark or back link, quest title, course/language
    label, and optional progress indicator.
-   Left panel: mission description, objective, relevant context, and
    hints.
-   Center panel: puzzle/game environment.
-   Right panel: code editor and output/console. Use tabs or stacked
    panels where needed.
-   Primary action: Run Code.
-   Secondary actions: Reset Code, Get Hint, and Return to Lesson.

The supplied Figma reference should guide the exact proportions and
arrangement. Keep the screen compact and functional.

#### Mission panel

Show:

-   Quest title.
-   Short story/context.
-   Clear objective.
-   Any relevant initial game state or values.
-   Hint control.

#### Puzzle environment

-   Show the initial state before execution.
-   Render the result based on the validated program outcome.
-   Use simple, purposeful visual feedback (for example: a door opens, a
    robot moves, a generator activates).
-   The environment must not imply success before validation has
    completed.
-   For MVP, a simple grid or room puzzle is sufficient; no complex
    physics or 3D world is required.

#### Code editor

Use Monaco Editor or an equivalent browser editor.

Required capabilities:

-   Syntax highlighting for the selected language.
-   Line numbers.
-   Indentation support.
-   Editable starter code.
-   Run action.
-   Reset to starter code.
-   Clear loading, disabled, and error states.

Nice-to-have capabilities:

-   Autocomplete.
-   Keyboard shortcuts.
-   Basic editor diagnostics.

#### Output and feedback

Show:

-   Execution state.
-   Program output.
-   Validation result.
-   Number of passed tests where appropriate.
-   Plain-language feedback.
-   Next action after success.

Never expose hidden test inputs or expected answers to the client.

### 6.6 Result / Completion State

On successful completion, show:

-   Quest completed status.
-   XP earned (first completion only).
-   Short explanation of the concept used.
-   Continue to next lesson/quest action.
-   Link back to course progress.

On unsuccessful attempts, keep the learner in the gameplay screen and
show actionable feedback.

### 6.7 Profile / Achievements

MVP profile can show basic account information, XP, level, and completed
courses. Achievement badges may be deferred to a later phase.

------------------------------------------------------------------------

## 7. Gameplay Design

### Core gameplay loop

**Read mission → Understand objective → Write code → Run code → Validate
→ See puzzle response → Learn from feedback → Complete quest.**

### Puzzle types

Use puzzle mechanics that teach actual programming concepts:

  -----------------------------------------------------------------------
  Puzzle type             Learning concept        Example interaction
  ----------------------- ----------------------- -----------------------
  Sequence                Statements and          Execute actions in the
                          execution order         correct order

  Variable                Variables and           Store and update a
                          assignment              value used by the
                                                  puzzle

  Operator                Arithmetic/comparison   Calculate a value or
                          operators               compare conditions

  Logic                   `if` / `else`           Choose an outcome based
                                                  on a condition

  Loop                    `for` / `while`         Repeat an action a
                                                  required number of
                                                  times

  Function                Functions, parameters,  Create a reusable
                          return                  action

  Final challenge         Combined concepts       Solve a multi-step
                                                  puzzle
  -----------------------------------------------------------------------

Puzzle themes should support the lesson, not distract from it.

### Example challenge: The Energy Door

**Learning objective:** use a conditional statement to decide whether a
door opens.

Mission: The door opens only when the energy value is at least 50.

Starter code:

``` python
energy = 75

# Write your condition below
```

Expected behavior:

-   If energy is at least 50, produce the `OPEN` outcome.
-   Otherwise, produce the `LOCKED` outcome.

The game environment should open the door only after the server confirms
that the submission passed validation.

### Hint system

Use progressive hints:

-   Hint 1: point the learner toward the relevant concept.
-   Hint 2: explain a relevant operator or syntax rule.
-   Hint 3: provide a more specific structural clue without necessarily
    revealing the complete solution.

Track hint usage if the product later needs learning analytics. For the
MVP, hints should not block completion or reduce XP.

### Retry behavior

-   Allow multiple attempts.
-   Preserve the learner's current editor content after a failed run.
-   Provide a reset action to restore starter code.
-   Do not award completion XP more than once.
-   Make error feedback understandable and actionable.

------------------------------------------------------------------------

## 8. Course and Content Model

The platform should support multiple programming languages through
course metadata and language-specific execution adapters.

### Suggested course structure

-   Course
    -   Chapter
        -   Lesson
            -   Challenge
                -   Test cases (server-side)

### Initial course strategy

The catalog may be designed for multiple languages, for example:

-   Python Fundamentals
-   JavaScript Fundamentals
-   HTML & CSS Fundamentals

For the first playable MVP, prioritize one complete course (recommended:
Python Fundamentals). Other courses can be displayed as "Coming soon" or
remain unpublished until their lessons, puzzles, and validation are
ready.

### Suggested first playable Python sequence

1.  Introduction and basic syntax.
2.  Variables.
3.  Data types.
4.  Operators.
5.  Conditional statements.
6.  Loops.
7.  Functions.
8.  Final challenge.

Each lesson should have at least one associated coding challenge where
practical.

------------------------------------------------------------------------

## 9. Technical Architecture

### Recommended stack

  -----------------------------------------------------------------------
  Layer                   Technology              Responsibility
  ----------------------- ----------------------- -----------------------
  Frontend                React + Vite            Application UI

  Styling                 Tailwind CSS or         Design system
                          existing project
                          styling

  Code editor             Monaco Editor           Code authoring

  Backend                 Laravel REST API        Authentication,
                                                  courses, progress,
                                                  submissions

  Database                MySQL                   Persistent application
                                                  data

  Authentication          Laravel Sanctum         User authentication

  Code execution          Isolated execution      Run submitted code
                          service (e.g. Judge0)

  Puzzle renderer         React components /      Render puzzle state
                          simple 2D grid
  -----------------------------------------------------------------------

Use the team's existing framework choices where already established. Do
not introduce a new framework without a clear need.

### High-level execution flow

1.  React submits challenge ID, selected language (or derives it from
    the challenge), and source code to Laravel.
2.  Laravel authenticates the user and checks that the challenge is
    available.
3.  Laravel validates request size, language, and submission limits.
4.  Laravel sends the code to an isolated execution service.
5.  Execution service runs the code with strict resource limits.
6.  Laravel receives execution output/status.
7.  A server-side validator compares results against server-held test
    cases.
8.  Laravel records the submission and updates progress/reward if
    completion is confirmed.
9.  React displays the result and updates the puzzle environment.

### Security requirements --- mandatory

Untrusted learner code must never run directly inside the Laravel
process, the main application server, or the browser's privileged
application context.

The execution environment must provide:

-   Process/container isolation.
-   CPU and memory limits.
-   Execution time limit.
-   Output size limit.
-   Network access disabled unless explicitly required.
-   Restricted filesystem access.
-   No access to application secrets, database credentials, or host
    resources.
-   Request rate limiting.
-   Server-side test cases and validation.
-   Safe handling of execution-service errors and timeouts.

Do not use `eval()` or equivalent execution of user-submitted code in
the main application.

For HTML/CSS learning, use a separately sandboxed preview (for example,
a restricted iframe with an appropriate sandbox policy). Do not mix
HTML/CSS preview execution with the Python/JavaScript code runner.

### Execution states

The API/UI should support at least:

-   `queued`
-   `processing`
-   `accepted`
-   `wrong_answer`
-   `runtime_error`
-   `time_limit`
-   `compile_error`
-   `execution_error`

Map the execution provider's statuses into QuestLine's own stable status
vocabulary.

------------------------------------------------------------------------

## 10. Data Model

Suggested relational entities:

### `users`

-   `id`
-   `name`
-   `email`
-   `password`
-   `xp` (default 0)
-   `level` (default 1)
-   timestamps

### `courses`

-   `id`
-   `title`
-   `slug`
-   `language`
-   `description`
-   `difficulty`
-   `thumbnail`
-   `is_published`
-   timestamps

### `chapters`

-   `id`
-   `course_id`
-   `title`
-   `description`
-   `order_number`

### `lessons`

-   `id`
-   `chapter_id`
-   `title`
-   `content`
-   `learning_objective`
-   `order_number`
-   `is_published`

### `challenges`

-   `id`
-   `lesson_id`
-   `title`
-   `instructions`
-   `language`
-   `starter_code`
-   `xp_reward`
-   `difficulty`
-   `is_published`

### `challenge_test_cases`

-   `id`
-   `challenge_id`
-   `input_data` (nullable)
-   `expected_output`
-   `is_hidden`
-   `order_number`

Hidden test cases must never be returned by public challenge endpoints.

### `user_course_progress`

-   `id`
-   `user_id`
-   `course_id`
-   `status`
-   `progress_percentage`
-   `completed_at`

### `user_challenge_progress`

-   `id`
-   `user_id`
-   `challenge_id`
-   `status`
-   `attempts`
-   `best_score`
-   `completed_at`

### `submissions`

-   `id`
-   `user_id`
-   `challenge_id`
-   `source_code`
-   `execution_status`
-   `score`
-   `execution_time`
-   `created_at`

### `achievements` (optional for MVP)

-   `id`
-   `name`
-   `description`
-   `icon`
-   `xp_reward`

### `user_achievements` (optional for MVP)

-   `id`
-   `user_id`
-   `achievement_id`
-   `unlocked_at`

Use foreign keys and appropriate indexes. Enforce uniqueness for
user/course progress and user/challenge progress records. Award XP
transactionally and idempotently so repeated requests cannot duplicate
completion rewards.

------------------------------------------------------------------------

## 11. API Requirements

Suggested REST endpoints:

  Method   Endpoint                       Purpose
  -------- ------------------------------ ---------------------------------
  POST     `/api/register`                Register
  POST     `/api/login`                   Login
  POST     `/api/logout`                  Logout
  GET      `/api/user`                    Current user
  GET      `/api/courses`                 Course catalog
  GET      `/api/courses/{id}`            Course detail
  GET      `/api/courses/{id}/chapters`   Course chapters
  GET      `/api/lessons/{id}`            Lesson detail
  GET      `/api/challenges/{id}`         Public challenge detail
  POST     `/api/challenges/{id}/run`     Submit and execute code
  GET      `/api/submissions/{id}`        Submission result/status
  GET      `/api/progress`                Current learner progress
  GET      `/api/achievements`            Learner achievements (optional)

### Example run request

``` json
{
  "source_code": "energy = 75\nif energy >= 50:\n    print('OPEN')\nelse:\n    print('LOCKED')"
}
```

The challenge's language should be determined server-side from the
challenge record rather than trusted from a client-provided language
field.

### Example response

``` json
{
  "submission_id": 123,
  "status": "accepted",
  "passed_tests": 2,
  "total_tests": 2,
  "xp_earned": 100,
  "message": "Great! You opened the energy door."
}
```

Do not return hidden test inputs, expected outputs, private validator
logic, or execution credentials.

For long-running execution, use a submission ID and polling/status
endpoint rather than keeping an HTTP request open indefinitely.

------------------------------------------------------------------------

## 12. Progression and Reward Rules

### XP

-   Award XP for first successful completion of a challenge.
-   Failed attempts do not award completion XP.
-   Retrying an already completed challenge must not duplicate its
    first-completion reward.
-   Hint usage should not prevent completion.
-   Keep XP award logic on the backend.

### Progress

-   Mark a challenge complete only after server-side validation passes.
-   Update lesson/chapter/course progress from completed required
    challenges.
-   Unlock the next item according to explicit course rules.
-   Recalculate progress on the backend.

### Level

A simple level formula can be introduced after the XP system is stable.
Keep the initial level thresholds configurable rather than hard-coded
throughout the frontend.

------------------------------------------------------------------------

## 13. MVP Priorities

### P0 --- Must have

-   Registration/login.
-   Dashboard matching the supplied visual reference.
-   Course catalog.
-   Course detail and learning path.
-   Lesson content page.
-   Gameplay layout.
-   Monaco Editor or equivalent.
-   One working language execution integration (Python).
-   Isolated code execution.
-   Server-side test-case validation.
-   Success/error feedback.
-   Submission history sufficient for debugging.
-   Progress persistence.
-   First-completion XP reward.

### P1 --- Should have if time permits

-   JavaScript course and execution.
-   HTML/CSS sandboxed preview.
-   Progressive hint system.
-   Quest map polish.
-   Achievement badges.
-   More puzzle variations.
-   Better responsive behavior.

### P2 --- Later

-   Leaderboard.
-   Daily quests.
-   Adaptive difficulty.
-   AI learning assistant.
-   Multiplayer.
-   Advanced analytics.

------------------------------------------------------------------------

## 14. Acceptance Criteria

The MVP is considered demonstrable when all of the following work:

1.  A new user can register and log in.
2.  The dashboard displays the user's current course and progress.
3.  The user can open an available course and lesson.
4.  The lesson explains a programming concept and provides an example.
5.  The user can start its associated coding puzzle.
6.  The editor accepts and preserves code input.
7.  The user can submit code for isolated execution.
8.  Correct code passes server-side test cases.
9.  Incorrect code receives a useful result without revealing hidden
    test cases.
10. The puzzle only displays success after validation passes.
11. A successful first completion awards XP exactly once.
12. Progress remains correct after the user refreshes or logs in again.
13. The user can continue to the next available lesson or quest.
14. Execution limits and rate limits prevent the code runner from being
    used without reasonable controls.

------------------------------------------------------------------------

## 15. Suggested Development Sequence

1.  Confirm the Figma reference and translate its colors, spacing,
    typography, and layout into reusable design tokens.
2.  Build the application shell and dashboard.
3.  Build course catalog, course detail, and lesson pages.
4.  Build the gameplay layout using mocked puzzle data.
5.  Integrate Monaco Editor.
6.  Integrate the isolated Python execution service.
7.  Implement server-side test-case validation.
8.  Connect puzzle success/failure states to execution results.
9.  Implement progress and XP persistence.
10. Test the full learner journey from login through quest completion.
11. Polish responsive behavior, accessibility, and error states.

Build one complete vertical slice before expanding content: one lesson,
one puzzle, real code execution, validation, visible game response, and
saved progress.

------------------------------------------------------------------------

## 16. Instructions for the AI Coding Agent

Treat this document and the supplied QuestLine Figma file as the product
requirements and visual reference.

Before implementing:

1.  Inspect the existing repository and identify its current frontend,
    backend, routing, styling, and database structure.
2.  Reuse existing working code and conventions where possible.
3.  Do not replace or delete existing project files without
    understanding their purpose.
4.  Identify missing requirements and propose a concise implementation
    plan.
5.  Keep frontend, backend, and execution-service responsibilities
    separate.

During implementation:

-   Follow the QuestLine visual direction: compact, dark, minimal,
    yellow accent.
-   Do not invent a different dashboard or branding direction.
-   Build reusable components and keep course content data-driven.
-   Do not hard-code course progress or XP in the frontend.
-   Never execute user code in the Laravel process or main browser
    context.
-   Keep hidden test cases and validation logic server-side.
-   Handle loading, empty, success, failure, timeout, and
    service-unavailable states.
-   Do not claim a feature is complete unless it is implemented and
    tested.

At the end of each implementation phase, report:

-   Files created or changed.
-   Features implemented.
-   Commands or migrations required.
-   Tests performed and their results.
-   Known limitations and next steps.

**Definition of done:** a beginner can complete one real coding quest
from lesson to execution, validation, game feedback, and persisted
progress.
