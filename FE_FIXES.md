# FE Fixes — code review minus list

Focus: frontend reliability/tooling, design-system reconciliation, and the backend stabilization follow-up (curriculum seeding, archived-course visibility, Judge0 publication gate) recorded at the end of this file.

## Phase 1 — Performance + smooth first load ✅ (built 2026-12-27)

- [x] **Code splitting** — `components/App.jsx`: all 10 pages now `React.lazy`, wrapped in `<Suspense fallback={<RouteLoading/>}>`
- [x] **Monaco out of main bundle** — `pages/ChallengePage.jsx`: `CodeEditor` now `lazy(() => import(...))` with its own Suspense fallback; loads only when a challenge page opens
- [x] **Vendor chunking** — `vite.config.js`: `manualChunks` → `monaco` chunk + `react-vendor` chunk (cacheable independently of app code)
- [x] **CSRF pre-flight removed** — `api.js`: no more `GET /sanctum/csrf-cookie` before every mutation; the existing 419 refresh-and-retry handles expiry (saves 1 roundtrip per action)
- [x] **"Checking your session…" removed on load** — `context/AuthContext.jsx`:
  - last logged-in user cached in `localStorage` (`questline.user`) and rendered **synchronously** on reload → app paints instantly, no blocking gate
  - background `GET /api/user` revalidates silently; only a `401` clears the cache (network/5xx keeps the cached user on screen)
  - `HomeLayout` / `AdaptiveLayout` (`App.jsx`) no longer wait on the session check
  - `AuthPage` no longer shows the session gate — logged-in users are redirected immediately from cache
  - `ProtectedRoute` gate now only appears for a first-time deep link with no cache (identity unknown), never on normal reload
  - logout / 401 clear the cache
- [x] **Rebuild** — `npm run build` ✅ (2026-12-27, 8.2s; all pages code-split, Monaco isolated in its own lazy `monaco` chunk)

**Expected effect:** first paint shows real content immediately (landing/dashboard), initial JS no longer includes ~5 MB Monaco, mutations are 1 request instead of 2, repeat visits get independent vendor-cache hits.

## Done today (2026-12-27) — curriculum + UI pass

Code complete, **built** (2026-12-27, `npm run build` ✅).

- [x] **Curriculum restructure** — only the **Python** course remains (HTML/JS courses deleted from seeder and DB). Hierarchy is Course → Chapters (= Worlds) → Lessons → Challenges.
- [x] **4 worlds seeded** (30 lessons): 1 Baby Steps (10) · 2 First Commands (6) · 3 Making Decisions (7) · 4 Repetition (7). World 1 lessons carry 10 challenges / 17 test cases. Challenges stay `is_published=false` until a Judge0 API key ships.
- [x] **Every em dash removed** — grep-verified zero in `resources/js`, seeders, and DB lesson content.
- [x] **"PY" course-mark badge removed** from every card: `CourseCard`, `CourseDetail` hero, `Dashboard` rows, `MyLearningPage` (dead CSS + `languageMark()` helpers deleted).
- [x] **Explore card redesigned** — 16:9 banner, `COURSE n` eyebrow, title, description, difficulty + lesson-count pills. Banner loads `/images/courses/python.png` with gradient fallback on error.
- [x] **New `CourseProgressCard`** — banner + `COURSE` eyebrow + title + circular ring `% Complete`. Used for Active courses and (as completed-course cards) Recent activity.
- [x] **New `ui/ProgressRing.jsx`** — reusable SVG ring (dashboard level + progress cards).
- [x] **Continue learning → full-width hero** — progress bar + `%` top-left, `COURSE` / title / `Next exercise`, `Continue Learning` + `View course` buttons, artwork with dark scrim.
- [x] **Level card redesigned** — avatar inside the XP ring, `Level N` 14px below, XP caption. "Learner level" / "Your progress" copy removed.
- [x] **Course outcomes shortened** — "What you'll learn" now lists the 4 world blurbs instead of every per-lesson objective (~30 rows → 4).
- [x] **Rebuild** — `npm run build` ✅ (2026-12-27)

**Not started:** the learner-facing lesson sandbox UI (separate track). Backend `LessonSandboxService` was later hardened (see Backend section). FE_FIXES Phase 4 styling debt: direction chosen (keep custom CSS); tokenization done, live-browser 419 check still pending.

## Phase 2 — Reliability ✅ (2026-12-28)

- [x] **Error boundaries** — `components/ErrorBoundary.jsx` catches render/lifecycle errors and renders a custom or default fallback; `components/RouteErrorBoundary.jsx` wraps `<Outlet />` in `AppLayout`/`PublicLayout` and `<Routes>` in `App.jsx`, and resets when the pathname changes. Root boundary in `app.jsx` shows a full-page reload fallback. Route fallback uses `ErrorState` with "Try again" + "Back to home".
- [x] **`document.title` per route** — `hooks/useDocumentTitle.js`; default `QuestLine — Learn by solving` (matches the Blade title), page titles `${title} | QuestLine`. Applied to all routed pages plus NotFound.
- [x] **Shared language constants** — `constants/languages.js` (keys align with backend identifiers `python`, `javascript`, `html-css`; Judge0 numeric IDs stay backend-owned in `config/judge0.php`); used by `ChallengePage.jsx` and `CodeEditor.jsx`.
- [x] **Shared execution constants** — `constants/execution.js` (`EXECUTION_STATUS_LABELS`, `isRunnerErrorCode`, `executionStatusLabel`, `executionTone`); runner/configuration failures (`runner_*`, `challenge_language_unsupported`, `challenge_not_configured`) are shown as warnings, not learner code errors. Label coverage added for `runner_submission_failure`, `runner_poll_failure`, `runner_disabled`, `memory_limit`, `output_limit`, `network_error`, `csrf_expired`.
- [x] **Related reliability fixes**
  - `api.js`: `isAbortError`; abort errors rethrown untouched; network failures normalized to `ApiError` (`code='network_error'`, status 0, `retryable=true`); 419 refresh-and-retry forwards the abort signal; a second 419 throws non-retryable `csrf_expired` with a friendly message; 401 invokes the unauthorized handler.
  - `context/AuthContext.jsx`: cached user shape-validated (malformed/non-JSON cache cleared); `/api/user` revalidation aborts on unmount; login/register reject incomplete user payloads; logout treats 401 as already signed out and rethrows other failures so the user stays signed in.
  - `pages/AuthPage.jsx`: redirect target preserves pathname + search + hash for both `<Navigate>` and post-login navigation.
  - `pages/LessonPage.jsx`: next-lesson unlock state comes from the run response (`next_lesson_id`, `next_lesson_unlocked`); runner failures render `[WARN]` + "Runner issue, not a code error." instead of `[ERROR]`; `.console-line-warn` added in `pages.css`.

## Phase 3 — Maintainability ✅ (2026-12-28)

- [x] **`useFetch()` hook** — `hooks/useFetch.js` returns `{ data, error, errorCode, isLoading, reload, setData }`, uses `AbortController`, masks stale-path data while loading, and supports functional `setData`. Adopted by Dashboard, CourseCatalog, CourseDetail (two parallel fetches), MyLearningPage, AchievementsPage, LandingPage, ProfilePage.
- [x] **ESLint** — `eslint.config.js` (flat config; `@eslint/js` recommended + `react-hooks` classic rules `rules-of-hooks: error`, `exhaustive-deps: warn`). The v7 React Compiler rules are intentionally not enabled because existing loader/form-sync patterns trip `set-state-in-effect`/`refs` errors. Script: `npm run lint`.
- [x] **Type checking** — `tsconfig.json` with `allowJs`, `checkJs`, `noEmit`; `npm run typecheck` (`tsc --noEmit`). Component prop JSDoc/defaults fixed so app and test files typecheck clean. No source migration to `.ts`/`.tsx`.
- [x] **Frontend tests** — Vitest + React Testing Library + jsdom (`vitest.config.js`, `resources/js/test/setup.js`). 9 test files / 81 tests covering `api.js`, `useFetch`, `useDocumentTitle`, `ErrorBoundary`/`RouteErrorBoundary`, `AuthContext`, `AuthPage` redirect + validation, `LessonPage` unlock + runner errors, language/execution constants. Scripts: `npm test`, `npm run test:watch`.

### Verification (2026-12-28)

- `npm run lint` — clean
- `npm run typecheck` — clean
- `npm test` — 9 files, 81 tests passed
- `npm run build` — passed (9.13s)

Backend baseline before backend phases: `php artisan test --compact` was green (51 tests, 566 assertions); final result after backend phases: 80 tests, 776 assertions passed (see Backend section).

## Phase 4 — Styling debt (partially done 2026-12-28)

- [x] ~5,400 lines hand-written CSS vs installed Tailwind v4 → **direction chosen: keep the custom CSS architecture** (no Tailwind migration, no stylesheet rewrite, no CSS restructuring). Tailwind v4 remains the existing build/utility layer.
- [x] **Design tokens reconciled** — `resources/css/tokens.css` carries the official palette (`#FFC857` primary, `#E6A93E` hover, `#3B2F14` primary-soft, `#F1F3FF` text, `#FFC857` warning, `#A99BFF` accent, `#181D3B` indigo) mirrored in `@theme` + `:root`. Remaining raw colors in `components.css`/`pages.css` moved into tokens with unchanged rendered values: indigo gradient stops (`--color-surface-indigo-light/mid/deep`), Continue Learning hero scrim (`--color-overlay-strong/mid/soft`), and the fixed light lesson stage (`--color-stage-bg/text/muted`). `docs/DESIGN_SYSTEM.md` updated to match (palette, derived/supporting tokens, components, routes, reliability utilities, tooling). Raw-color check 2026-12-28: only `resources/css/tokens.css` and the documented `theme-color` meta in `resources/views/app.blade.php` contain raw colors.
- [x] **419 retry path** — covered by unit tests in `resources/js/api.test.js` (refresh + retry once with forwarded abort signal, non-retryable `csrf_expired` on second 419, refresh failure). Live-browser verification against a real expired session is still pending.

## Backend stabilization (2026-12-28)

- [x] **Non-destructive, idempotent curriculum seeding**
  - New migrations: `2026_12_28_150835_add_slug_to_challenges_table.php` (nullable unique `challenges.slug`) and `2026_12_28_150835_add_archived_at_to_courses_table.php` (nullable indexed `courses.archived_at`). `Course` has `notArchived`/`active` scopes; `CourseFactory` has an `archived()` state.
  - `CourseSeeder` reconciles the Python course by `order_number`, publishes the 4 chapters / 30 lessons, restores an archived Python course, and unpublishes (never deletes) stale chapters/lessons/challenges.
  - `PythonChallengeSeeder` reconciles the 10 challenges by deterministic slugs (`python-send-the-first-signal` through `python-the-baby-steps-trial`), adopts legacy slug-less challenges by lesson + title while preserving IDs, progress and submissions, syncs test cases (17 total) and deletes only stale test cases, unpublishes stale challenges, and recalculates progress. The old destructive `Challenge::query()->delete()` was removed.
  - Legacy non-Python courses are deleted only when zero learner data exists (`user_course_progress`, `user_lesson_progress`, `user_challenge_progress`, `submissions`); otherwise the course and its children are unpublished and `archived_at` is set while all learner data is preserved.
- [x] **Archived/unpublished course visibility**
  - Catalog lists only published, non-archived courses; direct `show` of an unpublished non-archived course still returns `coming_soon`; archived courses 404 on `show` and `chapters`; lessons/challenges under archived courses 404 (show, complete, run, submit) even when children are published.
  - `LearningPathService`, `DashboardController`, `ProfileController` and `ProgressController` exclude non-active courses; `ChallengeController@index` excludes archived course content.
- [x] **Judge0 live publication gate**
  - New `app/Services/Judge0PublicationGate.php`: publication requires `JUDGE0_ENABLED=true`, `JUDGE0_VERIFIED=true`, a fresh health check (bypasses the 30s cache) and a real Python probe through `ChallengeRunnerService::runOnce("print('questline-probe-ok')", 'python')` returning `accepted` with normalized stdout `questline-probe-ok`.
  - `PythonChallengeSeeder` publishes only when the gate is ready; otherwise challenges stay or become unpublished (including re-seeding after a previously passing probe fails). Blocked statuses: `disabled`, `unverified`, health statuses, runner error codes, or `probe_failed`. Publication changes never delete challenges, test cases, submissions or learner progress.
  - `JUDGE0_ENABLED=false` and `JUDGE0_VERIFIED=false` remain the defaults. No `.env` or credentials were created or modified.
- [x] **Lesson sandbox hardening (backend)** — `LessonSandboxService` now adds a per-run random nonce to the harness trace marker (`##QUESTLINE##<nonce>`) so learner `print()` output cannot forge a trace; fixed grid-mode result assembly (`array_merge` instead of `$payload + [...]`, which previously discarded `stdout` and `trace` overrides); empty learner stdout normalizes to `null`. Grid mode still has no seeded lessons and the learner-facing sandbox UI remains a separate track.
- [x] **Tests** — `tests/Feature/CurriculumSeederTest.php`, `tests/Feature/ArchivedCourseVisibilityTest.php`, `tests/Feature/Judge0PublicationGateTest.php`, and `tests/Feature/LessonSandboxServiceTest.php` added; existing tests updated with the probe-aware `tests/TestCase::fakeJudge0Probe()` HTTP fake.
- [x] **Docs** — `JUDGE0_LIVE_VERIFICATION.md` updated: tinker lookup uses slug `python-store-the-energy-reading` (title `Store the energy reading`), documents the live publication gate including unpublish-on-failure, and records the live status below.

### Judge0 live verification status (2026-12-28)

- Attempted the real unmocked Python probe directly against public CE (`https://ce.judge0.com`) outside app config: `GET /languages/71` returned HTTP 200 (Python 3.8.1, id 71); `POST /submissions?base64_encoded=false&wait=false` with `print('questline-probe-ok')` and language 71 returned HTTP 502 (Cloudflare Bad gateway from origin `ce-zag.judge0.com`) on two attempts at 15:19 UTC.
- **Result: live Judge0 execution is NOT verified.** `JUDGE0_ENABLED=false` and `JUDGE0_VERIFIED=false` remain unchanged, seeded challenges stay unpublished, and no live integration is claimed. All Judge0 coverage is via mocked HTTP tests.
- To unblock: retry the direct runner check and seeded probe once the provider's submission endpoint recovers, or configure `JUDGE0_API_URL` for a working self-hosted/RapidAPI Judge0 instance, then follow `JUDGE0_LIVE_VERIFICATION.md`.

### Final verification (2026-12-28)

- `php artisan test --compact` — **80 tests, 776 assertions passed** (baseline before backend changes: 51 / 566).
- `vendor/bin/pint --format agent <changed PHP files>` — clean (no changes needed). `vendor/bin/pint --dirty` is unavailable because this workspace has no `.git` directory.
- `npm run lint` — clean.
- `npm run typecheck` — clean.
- `npm test` — 9 files / 81 tests passed.
- `npm run build` — passed in 9.20s (only existing Vite/Rolldown `MODULE_LEVEL_DIRECTIVE` and chunk-size warnings).
- Raw-color grep — only `resources/css/tokens.css` and the documented `theme-color` meta in `resources/views/app.blade.php`.
- Stale-reference grep — no remaining `Restore the energy cell` references.
- **Blockers / not run:** no `.git` (no diff/status, no `--dirty`); no `.env` and no `database/database.sqlite` (local `php artisan migrate:status` not runnable; tests use SQLite `:memory:`; no local DB modified). Live-browser 419 expiry check and learner-facing lesson sandbox UI remain pending.
