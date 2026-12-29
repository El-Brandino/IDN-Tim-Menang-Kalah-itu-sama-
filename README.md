# QuestLine

QuestLine is a beginner-friendly coding learning app built with Laravel, React, a Blade-rendered single-page app, Sanctum session auth, and a Judge0-backed code runner.

## Local setup

Requirements: PHP 8.3+, Composer, Node.js 20+ with npm, and SQLite.

```powershell
composer install
npm install
Copy-Item .env.example .env
php artisan key:generate
php artisan migrate --seed
npm run build
```

Run the app locally:

```powershell
composer run dev
```

Or run the Laravel server and Vite separately:

```powershell
php artisan serve
npm run dev
```

The app is served at `http://localhost:8000` by default. Same-origin requests from whichever host serves the app (including a Laragon virtual host) are automatically treated as stateful by Sanctum; `SANCTUM_STATEFUL_DOMAINS` is only needed for additional frontend hosts.

## Coding runner (Judge0)

Code execution is disabled and unverified by default (`JUDGE0_ENABLED=false`, `JUDGE0_VERIFIED=false`), so seeded challenges stay unpublished and lessons without published challenges can still be completed manually. Do not set `JUDGE0_VERIFIED=true` or publish challenges until an operator completes the live verification steps in [JUDGE0_LIVE_VERIFICATION.md](JUDGE0_LIVE_VERIFICATION.md).

Once verified, run `php artisan db:seed --class=PythonChallengeSeeder --no-interaction` to publish challenges. Lessons with published challenges require completing the challenge before the lesson is marked complete.

## Testing and checks

```powershell
php artisan test --compact
vendor/bin/pint --dirty --format agent
npm run build
```

Feature tests fake Judge0 HTTP calls, so they do not need network access. All runner errors are returned as safe application-level errors that do not expose provider details or credentials.
