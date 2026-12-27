# FE Fixes — code review minus list

Focus: frontend only. Backend is read-only context.
Phases are executed one at a time and stopped for confirmation before any build.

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

**Not started:** FE_FIXES Phases 2, 3, 4 below, and the lesson sandbox (separate track, planned for tomorrow).

## Phase 2 — Reliability (not started)

- [ ] **No ErrorBoundary**: one runtime error = white screen → top-level `ErrorBoundary` + per-route fallback
- [ ] **No `document.title` per route** → small `useDocumentTitle` hook
- [ ] **Duplicated language constants** (`ChallengePage` / `Dashboard` / `CodeEditor`) → shared `constants/languages.js`

## Phase 3 — Maintainability (not started)

- [ ] **Repeated fetch boilerplate** in 6 pages → `useFetch()` hook
- [ ] **No linter** → ESLint + `eslint.config.js` (react, hooks rules) + `lint` script
- [ ] **No type checking** → JSDoc + `checkJs`, or incremental TypeScript
- [ ] **No frontend tests** → Vitest + Testing Library for critical flows

## Phase 4 — Styling debt (not started)

- [ ] ~5,400 lines hand-written CSS vs installed Tailwind v4 → pick one direction
- [ ] Re-verify 419 retry path under session expiry after Phase 1 ships
