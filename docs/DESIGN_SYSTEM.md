# QuestLine Design System

> **Learn a Concept. Write Real Code. Solve the Quest.**

This document is the source of truth for QuestLine's visual language, interaction patterns, and reusable component library. It describes what is implemented in `resources/css` and `resources/js/components` and how to extend the UI without drifting from the system.

---

## 1. Brand Identity

QuestLine is a dark-first, code-native learning platform. The interface should feel like a focused developer workspace: calm dark surfaces, one confident yellow accent that marks progress and primary actions, indigo gradient surfaces for course art, and crisp monospace details that connect the UI to real code.

| Attribute | Direction |
| --- | --- |
| Personality | Focused, technical, encouraging, honest |
| Visual tone | Dark surfaces, high-contrast text, Quest Yellow primary accent, indigo course surfaces, soft lavender secondary accent, subtle depth |
| Signature color | Quest Yellow `#FFC857` (used for primary actions, active states, XP, progress) |
| Typography | Inter for UI, Space Grotesk for headings, JetBrains Mono for code and metadata |
| Motion | Short, functional transitions (150–200ms); no decorative animation loops |
| Honesty rule | Never render fabricated stats, testimonials, activity, or placeholder API data. Empty and error states are real states. |

### Brand mark

`Brand` renders a rounded yellow square containing the `spark` icon followed by the wordmark **QuestLine** in Space Grotesk. It is used in the public header/footer, auth pages, and the sidebar.

```jsx
import Brand from '../components/Brand.jsx';

<Brand />
```

---

## 2. Architecture & File Structure

The UI is React 19 + Vite 8 + React Router 7 + Tailwind v4, with a token-driven custom CSS layer. All design decisions live in CSS custom properties; components consume tokens and semantic classes rather than raw values.

```text
resources/css/
├── app.css          # Entry: imports Tailwind, tokens, and all layers
├── tokens.css       # Palette, derived alpha tokens, type/space/radius/elevation/layout tokens
├── global.css       # Reset, base element styles, focus-visible, skip link, scrollbars, reduced motion
├── typography.css   # Type utility classes (.type-*, .page-title, .eyebrow, ...)
├── components.css   # UI primitives + domain components
├── layout.css       # App shell, sidebar, top navigation, public shell, auth layout, route states
└── pages.css        # Page compositions + page-specific responsive rules

resources/js/
├── components/
│   ├── ui/              # Reusable primitives (Button, Card, Badge, ...)
│   ├── layout/          # AppLayout, Sidebar, TopNavigation, PublicLayout
│   ├── ErrorBoundary.jsx, RouteErrorBoundary.jsx
│   ├── CourseCard.jsx, CourseProgressCard.jsx, ChallengeCard.jsx, LessonItem.jsx,
│   │   ChapterAccordion.jsx, AchievementCard.jsx
│   └── CodeEditor.jsx, Icon.jsx, Brand.jsx, App.jsx, ProtectedRoute.jsx
├── constants/           # languages.js (display/editor metadata), execution.js (status labels, runner error classification)
├── hooks/               # useFetch.js, useDocumentTitle.js
├── context/             # AuthContext.jsx
├── test/setup.js        # Vitest setup (jest-dom matchers, RTL cleanup)
└── pages/               # Route pages
```

**Import order in `app.css` is intentional:** tokens must load before globals, and globals before components, layouts, and pages so later layers can refine earlier ones. Do not add new CSS files without importing them in this order.

**No hardcoded color values outside `tokens.css`.** Component and page stylesheets reference CSS variables only; gradients, overlays, shadows, and the light lesson-stage palette are all tokenized. Tailwind utilities are available but the existing composition relies on the semantic component/page classes. Tailwind's `@theme` block mirrors the palette tokens so utilities and plain CSS share the same values; derived and supporting tokens live in `:root`.

**Frontend tooling:** ESLint (`eslint.config.js`, `npm run lint`), JS type checking with `allowJs` + `checkJs` (`tsconfig.json`, `npm run typecheck`), and Vitest + React Testing Library (`vitest.config.js`, `npm test`; tests are colocated as `*.test.js` / `*.test.jsx`). ESLint enables the classic `react-hooks/rules-of-hooks` (error) and `react-hooks/exhaustive-deps` (warn) rules only; the hooks plugin's React Compiler diagnostics are intentionally not enabled because existing loader/form-sync effects trip `set-state-in-effect` and `refs`.

### Fonts

Fonts are fetched at build time by `laravel-vite-plugin/fonts` (`bunny(...)` in `vite.config.js`) and emitted as local `.woff2`/`.woff` assets under `public/build/assets/`:

| Family | Weights | Role |
| --- | --- | --- |
| Inter | 400, 500, 600, 700 | Body copy, labels, buttons, navigation |
| Space Grotesk | 500, 600, 700 | Headings, display titles, brand wordmark |
| JetBrains Mono | 400, 500, 600 | Code, monospace labels, XP/level, metrics |

No runtime font CDN is used.

---

## 3. Color System

QuestLine is dark-mode only (`color-scheme: dark`). The palette is defined once in `tokens.css` and mirrored in Tailwind's `@theme` block.

### Official palette

| Token | Value | Usage |
| --- | --- | --- |
| `--color-primary` | `#FFC857` | Primary buttons, active nav, focus/selection accent, XP, progress, brand mark |
| `--color-primary-hover` | `#E6A93E` | Hover state for primary actions and links |
| `--color-primary-soft` | `#3B2F14` | Deep amber soft reference token (reserved) |
| `--color-primary-text` | `#111827` | Text/icons placed on primary yellow |
| `--color-bg` | `#080B12` | App background, editor/console background, code blocks |
| `--color-surface` | `#111827` | Cards, sidebar, panels, public footer |
| `--color-surface-elevated` | `#172033` | Elevated cards, toolbars, hover surfaces |
| `--color-surface-hover` | `#1E293B` | Hover fill, progress track |
| `--color-surface-indigo` | `#181D3B` | Indigo course/panel surface (Explore cards, progress cards, indigo gradients) |
| `--color-surface-indigo-light` | `#1A2142` | Mid stop (50%) of the course banner indigo gradient |
| `--color-surface-indigo-mid` | `#151A33` | Mid stop (55%) of the Continue Learning hero indigo gradient |
| `--color-surface-indigo-deep` | `#10142A` | Deep end stop for both indigo gradients |
| `--color-text` | `#F1F3FF` | Primary text |
| `--color-text-secondary` | `#CBD5E1` | Body copy on cards, descriptions |
| `--color-text-muted` | `#94A3B8` | Secondary metadata, helper copy, inactive nav |
| `--color-text-disabled` | `#64748B` | Disabled/placeholder text, decorative labels |
| `--color-border` | `#273449` | Default borders, inputs, dividers |
| `--color-border-subtle` | `#1E293B` | Low-emphasis borders inside cards and sections |
| `--color-border-active` | `#FFC857` | Active border reference |
| `--color-success` | `#4ADE80` | Completed lessons/challenges, success feedback |
| `--color-warning` | `#FFC857` | Runner/infrastructure warnings, caution states (shares the Quest Yellow hue) |
| `--color-error` | `#EF4444` | Validation errors, code errors, destructive actions |
| `--color-info` | `#38BDF8` | Informational states, challenge activity, start tile |
| `--color-accent` | `#A99BFF` | Lavender accent strokes, XP ring accents, and accent badges on indigo surfaces |

### Derived alpha tokens

Soft surfaces, tinted borders, the focus ring, overlays, and shadows are derived **only** from official palette colors with reduced opacity. They are documented here so new UI never introduces ad-hoc colors.

| Token | Value | Derived from |
| --- | --- | --- |
| `--color-primary-tint` | `rgb(255 200 87 / 0.1)` | `--color-primary` |
| `--color-primary-ring` | `rgb(255 200 87 / 0.35)` | `--color-primary` |
| `--color-success-soft` | `rgb(74 222 128 / 0.12)` | `--color-success` |
| `--color-success-border` | `rgb(74 222 128 / 0.35)` | `--color-success` |
| `--color-warning-soft` | `rgb(255 200 87 / 0.12)` | `--color-warning` |
| `--color-warning-border` | `rgb(255 200 87 / 0.35)` | `--color-warning` |
| `--color-accent-soft` | `rgb(169 155 255 / 0.12)` | `--color-accent` |
| `--color-accent-border` | `rgb(169 155 255 / 0.35)` | `--color-accent` |
| `--color-error-soft` | `rgb(239 68 68 / 0.12)` | `--color-error` |
| `--color-error-border` | `rgb(239 68 68 / 0.38)` | `--color-error` |
| `--color-info-soft` | `rgb(56 189 248 / 0.12)` | `--color-info` |
| `--color-info-border` | `rgb(56 189 248 / 0.35)` | `--color-info` |
| `--color-overlay` | `rgb(8 11 18 / 0.72)` | `--color-bg` |
| `--color-overlay-strong` | `rgb(8 11 18 / 0.92)` | `--color-bg` (Continue Learning hero scrim, 0% stop) |
| `--color-overlay-mid` | `rgb(8 11 18 / 0.7)` | `--color-bg` (hero scrim, 45% stop) |
| `--color-overlay-soft` | `rgb(8 11 18 / 0.3)` | `--color-bg` (hero scrim, 100% stop) |
| `--color-shadow` | `rgb(8 11 18 / 0.45)` | `--color-bg` |

### Supporting surface tokens

| Token | Value | Usage |
| --- | --- | --- |
| `--color-stage-bg` | `#EEF1FB` | Fixed light "lesson stage" panel background inside the dark shell |
| `--color-stage-text` | `#141A2E` | Text and program output on the light lesson stage |
| `--color-stage-muted` | `#5A6178` | Placeholder copy and icon color on the light lesson stage |

`--color-stage-*` is the only light surface in the product and is scoped to lesson output/gameplay panels; it is not a light-theme palette.

### Semantic state pattern

Every feedback state follows the same recipe:

- **Soft surface:** `--color-<tone>-soft`
- **Tinted border:** `--color-<tone>-border`
- **Foreground:** `--color-<tone>` (or `--color-text` for body copy on dark)

Tones: `primary`, `success`, `warning`, `error`, `info`, `neutral`.

---

## 4. Typography

| Token | Size / line-height | Typical use |
| --- | --- | --- |
| `--text-display` / `--leading-display` | 36px / 1.12 | Landing hero title (32px under 640px) |
| `--text-h1` / `--leading-h1` | 30px / 1.2 | Page titles, auth title (26px under 640px) |
| `--text-h2` / `--leading-h2` | 24px / 1.3 | Section titles, stat values (22px under 640px) |
| `--text-h3` / `--leading-h3` | 20px / 1.4 | Card titles, panel headings |
| `--text-body-lg` / `--leading-body-lg` | 16px / 1.6 | Lead paragraphs, lesson content, course descriptions |
| `--text-body` / `--leading-body` | 14px / 1.6 | Default UI text |
| `--text-caption` / `--leading-caption` | 12px / 1.5 | Metadata, eyebrows, badges, helper text |
| `--text-code` / `--leading-code` | 14px / 1.65 | Code blocks, console output, editor |

### Font tokens

- `--font-sans`: `'Inter', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
- `--font-display`: `'Space Grotesk', 'Inter', ui-sans-serif, system-ui, sans-serif`
- `--font-mono`: `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`

### Typography utility classes

| Class | Purpose |
| --- | --- |
| `.type-display`, `.type-h1`, `.type-h2`, `.type-h3` | Space Grotesk headings with negative tracking |
| `.type-body-lg`, `.type-body`, `.type-caption`, `.type-code` | Body/code scales |
| `.type-secondary`, `.type-muted` | Text color helpers |
| `.type-mono-label` | Uppercase 12px JetBrains Mono label with `0.08em` tracking |
| `.eyebrow` (+ `.eyebrow-dot`) | Yellow uppercase mono kicker above headings |
| `.page-title`, `.page-subtitle` | Page header title/subtitle pairing |
| `.section-title`, `.section-subtitle` | Section header pairing |
| `.text-link` | Primary yellow inline/nav link with animated arrow icon |

Monaco uses the same stack (`JetBrains Mono, monospace`) at 14px with 24px line height to match `.type-code`.

---

## 5. Spacing, Radius, Elevation

### 4px spacing scale

| Token | Value | Token | Value |
| --- | --- | --- | --- |
| `--space-1` | 4px | `--space-6` | 24px |
| `--space-2` | 8px | `--space-8` | 32px |
| `--space-3` | 12px | `--space-10` | 40px |
| `--space-4` | 16px | `--space-12` | 48px |
| `--space-5` | 20px | `--space-16` | 64px |

Component paddings: small `16px`, medium `20px`, large `24px`. Page sections use `32px`/`48px`/`64px` rhythm.

### Radius scale

| Token | Value | Usage |
| --- | --- | --- |
| `--radius-sm` | 6px | Small controls, code tiles, icons |
| `--radius-md` | 10px | Buttons, inputs, sidebar links, inner panels |
| `--radius-lg` | 14px | Cards, state panels, auth card |
| `--radius-xl` | 20px | Landing hero backdrop |
| `--radius-full` | 9999px | Pills, badges, avatars, progress tracks, status dots |

### Elevation

| Token | Value | Usage |
| --- | --- | --- |
| `--shadow-sm` | `0 1px 2px var(--color-shadow)` | Brand mark, primary hover |
| `--shadow-md` | `0 8px 24px var(--color-shadow)` | Elevated cards, auth card, mobile drawer, terminal mock |

Elevation is subtle and used sparingly; hierarchy is primarily established through surface value (`bg` → `surface` → `surface-elevated`) and borders.

### Layout tokens

| Token | Value | Purpose |
| --- | --- | --- |
| `--sidebar-width` | 264px | Expanded desktop sidebar |
| `--sidebar-collapsed-width` | 76px | Collapsed desktop sidebar |
| `--topnav-height` | 64px (60px ≤960px) | Authenticated top bar |
| `--content-max` | 1200px | Standard authenticated page max width |
| `--content-wide` | 1400px | Wide workspace pages |
| `--content-reading` | 900px | Reading-focused content |
| `--public-content-max` | 1160px | Public landing/header/footer content width |
| `--editor-height` | 420px (360px ≤960px, 320px ≤640px) | Code editor container |

---

## 6. Interaction & Accessibility

### Focus

- Global `:focus-visible`: `2px solid var(--color-primary)` with `2px` offset.
- Composite controls (cards, buttons, inputs, chips, links) use `--focus-ring: 0 0 0 3px var(--color-primary-ring)` via `box-shadow` with `outline: none`.
- `:focus:not(:focus-visible)` removes outlines for pointer users.
- A skip link (`.skip-link`) is the first focusable element on every layout and jumps to `#main-content`.

### Selection

`::selection` uses primary yellow background with `--color-primary-text`.

### Hover / active / disabled

| State | Standard treatment |
| --- | --- |
| Hover (primary button) | `--color-primary-hover`, `--shadow-sm`, `translateY(-1px)` |
| Hover (secondary) | `--color-surface-hover`, `--color-primary-ring` border, `translateY(-1px)` |
| Hover (ghost/icon) | `--color-surface-elevated` fill, text brightens to `--color-text` |
| Hover (card interactive) | `--color-primary` border, `--shadow-md`, `translateY(-2px)` |
| Active | Returns to baseline translation (`translateY(0)`) |
| Disabled | Opacity `0.55` (buttons) or `0.5` (icon buttons), `cursor: not-allowed`, no shadow/transform |
| Loading | Button disables, sets `aria-busy`, swaps in `Spinner` and optional `loadingLabel` |

Transitions use `--transition-fast: 150ms ease` for color/border/shadow/transform and `--transition-base: 200ms ease` for layout width and drawer motion.

### Motion preferences

`prefers-reduced-motion: reduce` disables smooth scrolling and reduces all animations/transitions to `0.01ms` with single iteration.

### Accessibility conventions

- Buttons that only show an icon use `IconButton` with a required `label` that sets `aria-label` and `title`.
- `ProgressBar` exposes `role="progressbar"` with min/max/now and an accessible label.
- `StatusIndicator` pairs color with text; color is never the only signal.
- `ErrorState` uses `role="alert"` + `aria-live="assertive"`.
- Runtime render errors are caught by `ErrorBoundary` / `RouteErrorBoundary` and announced through `ErrorState`, so a crash never leaves a blank page.
- Every page sets a route-specific `document.title` via `useDocumentTitle` (`${title} | QuestLine`, default `QuestLine — Learn by solving`).
- Mobile sidebar drawer closes on `Escape`, overlay click, route change, and explicit close button, and locks body scroll while open.
- Sidebar collapse state persists under `localStorage` key `questline.sidebar.collapsed`.
- All layouts set `min-width: 320px` and are usable at 320px width.

---

## 7. Breakpoints & Responsive Behavior

| Breakpoint | What changes |
| --- | --- |
| `≤1060px` | Secondary public nav links (`.public-nav-secondary`) hide |
| `≤1024px` | Dashboard grids collapse to one column; dashboard stats become 2 columns |
| `≤1023px` | Sidebar becomes an off-canvas drawer with overlay; topnav shows menu button; collapse toggle hides; main padding tightens |
| `≤960px` | Auth aside hides and mobile brand appears; landing hero/puzzle sections stack; detail and profile layouts stack; topnav height and editor height shrink; display/h1/h2 sizes reduce |
| `≤920px` | Public nav links hide (header keeps brand + auth/CTA actions) |
| `≤900px` | Challenge workspace stacks sidebar above editor |
| `≤760px` | Landing benefits become single column |
| `≤640px` | Single-column stat/course/achievement grids; toolbar stacks; buttons stretch; topnav hides context section and profile name, compacts XP; public gutters reduce; landing/admin spacing reduces; chapter triggers wrap |
| `≤480px` | Public header ghost (Sign in) button hides; primary CTA remains |
| `≤420px` | Profile stats become single column; hero footer XP wraps |

Browser support note: the layout relies on CSS Grid, custom properties, `:focus-visible`, and `min()`/`clamp`-style `min()` sizing — all baseline modern browsers.

---

## 8. Layouts & Navigation

### `PublicLayout`

Wraps marketing and public course browsing routes. Structure:

1. Sticky `.public-header` with `Brand`, public nav (`Explore`, `How it works`, `Puzzles`, `My Learning` where appropriate), and auth/CTA actions (`Sign in`, `Start Learning`).
2. `<main id="main-content">` for page content.
3. `.public-footer` with brand blurb, navigation links, and bottom legal/positioning line.

Guests see this on `/`, `/courses`, `/courses/:slug`, `/login`, and `/register` (auth has its own split layout). Signed-in users visiting `/courses` or `/courses/:slug` get `AdaptiveLayout`, which swaps to `AppLayout`.

### `AppLayout`

Authenticated shell:

- **Sidebar** (`Sidebar`): Brand, collapsible desktop mode (icon-only at 76px), primary navigation (Dashboard, Explore Courses, My Learning, Achievements, Profile), account summary, and real sign-out action. Active route highlighted with primary tint + ring. On ≤1023px it becomes a drawer with overlay, close button, and focus on Escape/route change.
- **TopNavigation**: mobile menu button (≤1023px), page context (`Section › Page`), real XP and level indicators, and profile link with avatar/name.
- **Main**: renders `<Outlet />` inside `#main-content`, max width governed by `.page-container` variants.
- **No fake chrome:** no placeholder search, notifications, or settings controls.

### `AuthPage`

Split layout: left brand aside with product promise and benefit list (hidden ≤960px), right form card with real validation errors, loading states, and route back link. Uses `AuthContext` only; no mocked auth.

### Route guards & error boundaries

- `ProtectedRoute` uses `LoadingState` while the session check is in flight (first visit with no cached user) and redirects guests to `/login` preserving the intended destination (pathname, search, and hash). `AuthPage` returns the user to that destination after login.
- `/` renders `LandingPage` for guests and redirects authenticated users to `/dashboard`.
- Unknown routes render `EmptyState` inside the adaptive shell with the title "Page not found".
- `app.jsx` wraps `AuthProvider > BrowserRouter > App` in the root `ErrorBoundary` with a full-page reload fallback. `RouteErrorBoundary` wraps `<Outlet />` in `AppLayout` and `PublicLayout` and `<Routes>` in `App.jsx`; it resets when the pathname changes and renders `ErrorState` with "Try again" + "Back to home".

### `AdaptiveLayout` & `HomeLayout`

`App.jsx` composes `HomeLayout` (landing redirect-aware) and `AdaptiveLayout` (public vs authenticated shell based on `user`) so public pages and course pages share one consistent chrome decision.

---

## 9. Component Library

All primitives live in `resources/js/components/ui/` and are exported as default React components. Icons come from `components/Icon.jsx` (`<Icon name="..." />`).

### Primitives

| Component | Props (defaults) | Notes |
| --- | --- | --- |
| `Button` | `variant` (`primary` \| `secondary` \| `ghost` \| `danger`), `size` (`sm` \| `md` \| `lg`), `isLoading`, `loadingLabel`, `disabled`, `type` (`button`) | Renders spinner + `aria-busy` while loading |
| `ButtonLink` | `to`, `variant`, `size`, `className`, rest | `react-router-dom` `Link` styled as a button |
| `buttonClassName` | `{ variant, size, className }` | Class helper for non-button elements |
| `IconButton` | `label` (required), `variant` (`ghost` \| `secondary`), `size` (`sm` \| `md`), `isLoading` | Accessible icon-only action; sets `aria-label` and `title` |
| `Card` | `as` (`section`), `variant` (`default` \| `elevated` \| `interactive`), `padding` (`none` \| `sm` \| `md` \| `lg`) | Base surface; interactive adds hover/focus affordance |
| `Badge` | `variant` (`neutral` \| `primary` \| `success` \| `warning` \| `error` \| `info` \| `outline`), `icon` | Uppercase mono pill for difficulty/status/meta |
| `ProgressBar` | `value` (0–100 clamped), `size` (`sm` \| `md` \| `lg`), `tone` (`primary` \| `success` \| `warning` \| `error` \| `info`), `label`, `showValue`, `valueLabel`, `ariaLabel` | Accessible progressbar |
| `StatusIndicator` | `tone`, `pulse`, `children` | Dot + text label; pulse respects reduced motion |
| `XPIndicator` | `xp`, `compact` | Mono pill with spark icon and “XP” unit |
| `LevelIndicator` | `level`, `compact` | Mono pill showing level |
| `Avatar` | `name`, `size` (`sm` \| `md` \| `lg`) | Initial-based circular avatar (`?` fallback) |
| `Breadcrumbs` | `items: [{ label, to? }]` | Last item rendered as current page; separators are decorative icons |
| `PageHeader` | `eyebrow`, `title`, `description`, `actions`, `breadcrumbs` | Standard page intro |
| `Spinner` | `size` (`sm` \| `md` \| `lg`) | CSS border spinner |
| `LoadingState` | `message`, `compact` | `role="status"` loading panel |
| `ErrorState` | `title`, `message`, `icon`, `tone`, `onRetry`, `retryLabel`, `action` | Alert panel with optional retry |
| `EmptyState` | `icon`, `title`, `description`, `action` | Dashed empty panel for real zero-data states |

### Domain components

| Component | Data source / props | Behavior |
| --- | --- | --- |
| `CourseCard` | `course`, `headingLevel`, `index` (optional) | 16:9 banner (`/images/courses/{slug}.png` with tokenized indigo gradient fallback), `COURSE` / `COURSE n` mono eyebrow, title, description, difficulty + lesson-count pills, optional progress, arrow link. Used on landing and catalog. |
| `CourseProgressCard` | `course`, `eyebrow`, `progress`, `status`, `to` | Banner + eyebrow + title + circular `ProgressRing` percentage. Used on the dashboard for active and completed course cards. |
| `ChallengeCard` | `challenge`, `index`, `total` | Shows challenge position, difficulty, type, status, title, note, and single primary action (Start/Review/Locked). Locked challenges render disabled action and preserve progression rules. |
| `LessonItem` | `lesson`, `number` | Lesson marker (number/lock/check), title, completed/in-progress/locked state, multi-challenge summary pills, and navigation affordance. Locked items are non-interactive. |
| `ChapterAccordion` | `chapter`, `defaultOpen` | Accessible disclosure with chapter index, title, description, lesson/challenge counts, chevron rotation, lesson list or empty note. |
| `AchievementCard` | `achievement` | Earned vs locked styling, icon, title, description, goal progress, unlock date. |
| `CodeEditor` | `language`, `value`, `onChange` | Monaco wrapper; resolves display/Monaco metadata through `constants/languages.js`; local workers registered via `MonacoEnvironment.getWorker`; `loader.config({ monaco })`; 14px JetBrains Mono/24px line height; no minimap; word wrap; automatic layout. |

### Reliability & data utilities

| Module | Purpose |
| --- | --- |
| `ErrorBoundary` | Class component catching render/lifecycle errors; accepts `fallback` (node or `{ error, reset }` render function), `resetKey`, `onError`, `onReset`. |
| `RouteErrorBoundary` | Router-aware wrapper that passes `location.pathname` as `resetKey` and renders `ErrorState` with retry + home actions. |
| `useFetch(path, { enabled })` | GET data hook returning `{ data, error, errorCode, isLoading, reload, setData }` with `AbortController`, stale-path masking while loading, and error-code propagation. |
| `useDocumentTitle(title?)` | Sets `document.title`; default `QuestLine — Learn by solving`, otherwise `${title} | QuestLine`. |
| `constants/languages.js` | `LANGUAGE_CONFIG` (`python`, `javascript`, `html-css`), `getLanguageConfig`, `getSupportedLanguages`. Keys align with backend identifiers; Judge0 numeric IDs stay backend-owned in `config/judge0.php`. |
| `constants/execution.js` | `EXECUTION_STATUS_LABELS`, `isRunnerErrorCode`, `executionStatusLabel`, `executionTone`. Runner/configuration codes (`runner_*`, `challenge_language_unsupported`, `challenge_not_configured`) map to the warning tone. |

### Editor & runner constraints

- `CodeEditor` imports Monaco and all five workers locally through Vite `?worker` imports (`editor`, `json`, `css`, `html`, `ts`). The `cdn.jsdelivr.net` string inside the bundle comes from `@monaco-editor/loader`'s unused default config; `loader.config({ monaco })` binds the bundled instance at startup.
- Both consoles distinguish **code errors** (submission result) from **runner/infrastructure errors**: `ChallengePage` renders the `is-runner` warning panel, while `LessonPage` logs runner failures as `[WARN]` + "Runner issue, not a code error." (`.console-line-warn`) and keeps `[ERROR]` for learner code failures. This distinction must be preserved in any restyle.
- Completion and next-lesson unlock state are confirmed by the backend response (`lesson_completed`, `next_lesson_id`, `next_lesson_unlocked`); the UI never marks a quest complete optimistically.

---

## 10. Page Compositions

| Route | Page | Layout / key sections |
| --- | --- | --- |
| `/` | `LandingPage` | Public layout; hero with real product promise + code/loop visual, 3-step learning process, featured paths from real `/api/courses` data (or honest empty state), coding-puzzle explanation with terminal flow, benefits grid, final CTA, footer |
| `/login`, `/register` | `AuthPage` | Split auth layout; real validation/login/register; loading and error states |
| `/dashboard` | `Dashboard` | App layout; continue-learning card, level/XP card, 4 real stat cards, course progress list, recent activity from real API, achievements preview; loading/error/empty states |
| `/learning` | `MyLearningPage` | App layout; real `/api/progress` data; summary stats, filter, progress cards, empty state with catalog CTA |
| `/courses` | `CourseCatalog` | Adaptive layout; search + difficulty filter chips, result count, responsive `CourseCard` grid, real empty state |
| `/courses/:slug` | `CourseDetail` | Adaptive layout; course hero, progress, objectives, `ChapterAccordion` learning path, status/next-up aside, locked progression markers |
| `/lessons/:lessonId` | `LessonPage` | App layout (protected); lesson workspace with reading panel, light output/gameplay stage, code editor, Run code sandbox console (`[WARN]` runner failures vs `[ERROR]` code failures), backend-confirmed completion, next-lesson unlock from the run response, previous/next navigation with lock messaging |
| `/challenges/:challengeId` | `ChallengePage` | App layout (protected) wide workspace; brief/objective sidebar, quest grid map, progressive hints, Monaco editor, run/submit controls, run console (samples, output, code vs runner errors), completion panel with XP sync to `AuthContext` |
| `/achievements` | `AchievementsPage` | App layout; earned summary + progress, responsive `AchievementCard` grid, loading/error states |
| `/profile` | `ProfilePage` | App layout; profile edit form (real update endpoint), account record card, level/XP, real stats |
| `*` | NotFound | Adaptive layout `EmptyState` with return action |

---

## 11. Usage Guidelines

### Do

- Compose pages from `ui/` primitives and the five domain components before creating new markup.
- Style with tokens (`var(--color-*)`, `var(--space-*)`, `var(--radius-*)`, `var(--text-*)`) and semantic component classes.
- Give every interactive element visible hover, focus-visible, and disabled states.
- Use `LoadingState`, `ErrorState`, and `EmptyState` for every async surface that has real loading/error/empty outcomes.
- Keep copy honest: show real counts and data or an explanatory empty state.
- Keep locked progression rules in the UI unchanged: locked lessons/challenges must not navigate, and completion must come from server confirmation.
- Keep Monaco workers local and the editor container height driven by `--editor-height`.
- Use `IconButton` for icon-only actions and `aria-hidden="true"` on decorative icons/marks.
- Test at 320px, 640px, 1024px, and desktop widths.

### Don't

- Don't add colors outside `tokens.css` or hardcode hex/rgb values in component/page CSS.
- Don't add fake notifications, search, settings, testimonials, user counts, or placeholder API data.
- Don't modify `.env` or expose secrets/credentials in UI or docs.
- Don't bypass backend progression/publication rules or Judge0 status handling.
- Don't change API contracts or backend behavior for visual changes.
- Don't introduce new dependencies without approval.
- Don't use arbitrary spacing or radius values that bypass the 4px/token scales.
- Don't remove the skip link, focus styles, or reduced-motion handling.

### Adding a component

1. Check existing primitives/domain components for reuse.
2. Create the React component under `resources/js/components/ui/` (generic) or `resources/js/components/` (domain).
3. Add styles to `components.css` using tokens only; add responsive refinements in the existing `@media` blocks or component section.
4. Document it in the tables above if it becomes part of the shared library.
5. Verify with `npm run build` and the test suite.

### Adding a page

1. Compose from `PageHeader`, `Card`, state components, and domain cards.
2. Register the route in `resources/js/components/App.jsx` under the correct layout (`PublicLayout`, `AdaptiveLayout`, `ProtectedLayout`).
3. Add page styles in `pages.css` with desktop-first rules plus existing breakpoints (1024/960/900/760/640px).
4. Ensure loading/error/empty states use real API outcomes.
5. Confirm unknown/build errors via `npm run build`.

---

## 12. Verification & Known Constraints

- **Build:** `npm run build` emits bundled fonts and all five Monaco workers locally under `public/build/assets/`.
- **Tests & checks:** `php artisan test --compact` covers backend behavior and API contracts; `npm test` runs the Vitest + React Testing Library suite (`resources/js/**/*.test.{js,jsx}`) for the API client, `useFetch`, `useDocumentTitle`, error boundaries, `AuthContext`, `AuthPage`, `LessonPage`, and shared constants. `npm run lint` and `npm run typecheck` are expected to pass cleanly. Frontend changes are presentation/behavior-layer only and leave API responses unchanged.
- **Judge0 / live execution:** In development, live Judge0 can be unavailable or disabled (`JUDGE0_ENABLED`/`JUDGE0_VERIFIED`). The UI must continue to surface runner failures as distinct from user code failures, and tests mock Judge0 via `Http::fake`. Do not bypass this or publish unpublished challenges to force execution.
- **Chunk size:** The Monaco-heavy app bundle intentionally exceeds Vite's 500 kB chunk warning; monaco is already separated into local workers/features where Vite splits them. Revisit only if code-splitting Monaco is explicitly approved.
- **Data-dependent empty states:** With no published challenges/courses in a local database, pages correctly render empty states rather than fabricated content.
- **Dark theme only:** The official palette is dark-mode only; a light theme is out of scope until official light tokens are defined. The `--color-stage-*` tokens are a fixed light lesson-stage panel, not a theme.
- **Token enforcement:** Raw hex/rgb/hsl values in `resources/css` are allowed only inside `tokens.css`. Component/page CSS must consume variables; the `resources/views/app.blade.php` `theme-color` meta tag keeps its literal `#080B12` (matches `--color-bg`) because meta tags cannot read CSS variables.
