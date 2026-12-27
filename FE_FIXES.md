# FE Fixes — code review minus list

Focus: frontend only. Backend is read-only context.
Phases are executed one at a time and stopped for confirmation before any build.

## Phase 1 — Performance + smooth first load ✅ (code done, build pending)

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
- [ ] **Rebuild** — `public/build` predates these changes → `npm run build` (awaiting confirmation)

**Expected effect:** first paint shows real content immediately (landing/dashboard), initial JS no longer includes ~5 MB Monaco, mutations are 1 request instead of 2, repeat visits get independent vendor-cache hits.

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
