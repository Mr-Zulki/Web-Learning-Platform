# CodeCraft — Interactive Code Learning Platform

> A full-stack, browser-first interactive HTML5, CSS3, and JavaScript (ES2022) learning platform featuring an opaque-origin sandboxed test runner, split-screen IDE, 12-module sequential curriculum, offline-resilient sync, and a Fastify + PostgreSQL backend.

---

## 1. Executive Summary & Purpose

**CodeCraft** teaches modern semantic HTML5, responsive CSS3, and browser JavaScript through hands-on deliberate practice. Instead of passive video lectures or multiple-choice quizzes, learners write HTML, CSS, and JavaScript in a split-screen workspace, inspect responsive live previews across desktop/tablet/mobile viewports, and validate solutions against automated DOM, CSSOM, and runtime JavaScript assertion suites.

### Target Audience
- **Self-directed learners** seeking structured, browser-native frontend practice with instant automated feedback.
- **Bootcamps & educational cohorts** needing sequential module unlocks, progress analytics, streaks, and achievement badges.
- **Engineers evaluating sandboxed testbeds** looking for a clean monorepo pairing a React client, an opaque-origin iframe test harness, and a Fastify + PostgreSQL API.

### Key Highlights
- **Monorepo Architecture (`npm` workspaces)**: Cleanly separated into [`apps/web`](file:///C:/Users/HP/learning-platform/apps/web) (React + Vite), [`apps/api`](file:///C:/Users/HP/learning-platform/apps/api) (Fastify 5 + Drizzle ORM + PostgreSQL), and [`packages/shared`](file:///C:/Users/HP/learning-platform/packages/shared) (`@codecraft/shared` contracts and streak helpers).
- **Opaque-Origin Sandboxed Runner**: Learner HTML, CSS, and JS execute inside an offscreen `<iframe sandbox="allow-scripts">` (without `allow-same-origin`) via a nonce-verified `postMessage` protocol, preventing access to the parent app's DOM, cookies, or tokens.
- **Authenticated Persistence + Offline-Resilient Sync**: Supabase Auth provides browser sessions verified via JWKS by the Fastify API and persisted to PostgreSQL with Row-Level Security (RLS). A local write-ahead sync queue (`codecraft.sync-queue.v1`) coalesces and retries idempotent mutations across disconnects and refreshes.
- **Zero-Setup Local & Demo Fallback**: When Supabase environment variables are omitted, the frontend seamlessly falls back to `localStorage` persistence (`codecraft.db.v1`, `codecraft.drafts.v1`) with a pre-seeded demo account (`sarah@codecraft.dev`) and one-click exploration.
- **Ultra-Lean Custom IDE**: Custom regex-based syntax highlighter (`HTML5`, `CSS3`, `JavaScript`) with line numbers, tab indentation, `Cmd/Ctrl + Enter` execution, and zero heavy editor bundles (no Monaco or CodeMirror).

---

## 2. High-Level Architecture

```mermaid
flowchart TD
    subgraph Client ["apps/web (React 18 + Vite + TanStack Query)"]
        Pages["Pages: Landing (/), Auth (/auth), Dashboard (/dashboard),\nRoadmap (/roadmap), Workspace (/workspace/:id), Pricing (/pricing)"]
        Store["StoreProvider (src/lib/store.tsx)"]
        SyncQueue["Write-Ahead Sync Queue (src/lib/sync-queue.ts)"]
        IDE["CodeEditor + LivePreview (src/components/)"]
        Runner["Sandboxed Runner (src/lib/runner.ts + sandbox.ts)"]
        Iframe["Opaque-Origin &lt;iframe sandbox='allow-scripts'&gt;\n(DOM / CSSOM / JS Harness + Shims)"]
        LocalFallback[("LocalStorage Fallback\ncodecraft.db.v1 &amp; codecraft.drafts.v1")]
    end

    subgraph Shared ["packages/shared (@codecraft/shared)"]
        Contracts["Shared Types, API Contracts, Plan/Date Constants &amp; Streak Logic"]
    end

    subgraph Auth ["Supabase Auth"]
        GoTrue["Browser Auth Session &amp; Email Confirmation"]
        JWKS["JWKS Public Signing Keys"]
    end

    subgraph Backend ["apps/api (Fastify 5 + Drizzle ORM)"]
        AuthPlugin["JWKS JWT Verifier (jose)"]
        Routes["Routes: GET /health, GET/PATCH /me,\nPUT /me/time, POST /me/runs, PUT/DELETE /me/drafts/:id"]
        Repo["LearningRepository (PostgreSQL + RLS)"]
        DB[("PostgreSQL\nprofiles, progress, completions,\ndrafts, activity, runs")]
    end

    Pages --> Store
    IDE --> Runner
    Runner <-->|Nonce postMessage| Iframe
    Store <-->|When Supabase configured| GoTrue
    Store --> SyncQueue
    SyncQueue -->|Bearer JWT via /api| Routes
    Store <-->|Local/demo mode| LocalFallback
    AuthPlugin -->|Fetches & caches keys| JWKS
    Routes --> AuthPlugin
    Routes --> Repo
    Repo --> DB
    Client -.-> Shared
    Backend -.-> Shared
```

---

## 3. Tech Stack & Dependencies

| Layer | Technology | Version | Purpose / Notes |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | React | `^18.3.1` | Component UI and interactive IDE workspace |
| **Routing** | React Router DOM | `^6.26.2` | Client-side routing and `RequireAuth` route guards |
| **Server State** | TanStack React Query | `^5.108.4` | Caching, retry, and optimistic updates for `/me` |
| **Auth Client** | `@supabase/supabase-js` | `^2.120.0` | Browser authentication, session refresh, email callback handling |
| **Styling** | Tailwind CSS | `^3.4.14` | Utility classes with custom *Metallic Chic DevStudio* design tokens |
| **Build Tool** | Vite | `^5.4.10` | Dev server with `/api` proxy, HMR, and production bundling |
| **Backend Framework** | Fastify | `^5.2.1` | High-throughput HTTP API with Zod validation and structured logging |
| **Database & ORM** | PostgreSQL + Drizzle ORM + `postgres` | `^0.45.4` / `^4.1.0` | Relational persistence, SQL migrations, and RLS policies |
| **JWT Verification** | `jose` | `^6.2.19` | Asymmetric JWKS signature verification with key-rotation support |
| **Schema Validation** | Zod | `^4.6.7` | Request body/param/query validation and typed API error responses |
| **Language** | TypeScript | `^5.6.3` | Strict type safety across `web`, `api`, and `shared` |
| **Testing & Load** | Playwright, `tsx --test`, k6 | `^1.65.0` / `^4.19.3` | Unit, DB integration, curriculum, E2E sync, visual, and load tests |

---

## 4. Monorepo & Directory Structure

```
learning-platform/
├── package.json                         # Workspace root scripts & shared devDependencies
├── playwright.config.ts                 # Visual baseline test configuration
├── playwright.sync.config.ts            # Authenticated E2E sync test configuration
├── playwright.curriculum.config.ts      # Dev curriculum integrity test configuration
├── playwright.curriculum.prod.config.ts # Production build curriculum test configuration
│
├── packages/shared/                     # @codecraft/shared workspace package
│   ├── package.json
│   ├── src/
│   │   ├── index.ts                     # Barrel exports
│   │   ├── constants.ts                 # PLANS, LESSON_LEVELS, API_ERROR_CODES, date helpers
│   │   ├── user.ts                      # User, UserProfile, Plan contracts
│   │   ├── progress.ts                  # UserProgress, streak & completion utilities
│   │   ├── draft.ts                     # EditorFiles & Draft types
│   │   ├── activity.ts                  # Activity map helpers
│   │   ├── curriculum.ts                # Shared curriculum metadata contracts
│   │   ├── api.ts                       # MeResponse, Run/Draft/Plan request & response types
│   │   └── sync.ts                      # Shared sync contracts
│   └── test/index.test.ts               # Shared unit tests
│
├── apps/web/                            # @codecraft/web (React + Vite frontend)
│   ├── index.html                       # Entry HTML, Google Fonts, Material Symbols
│   ├── vite.config.ts                   # Vite config + /api proxy to backend
│   ├── tailwind.config.js               # "Metallic Chic DevStudio" theme tokens
│   └── src/
│       ├── App.tsx                      # Routes, RequireAuth, AuthCallbackNavigator, AuthNoticeToast
│       ├── main.tsx                     # React DOM mount
│       ├── index.css                    # Tailwind directives & custom scrollbar/editor styles
│       ├── components/
│       │   ├── Chrome.tsx               # SiteHeader, SiteFooter, PageShell
│       │   ├── CodeEditor.tsx           # HTML/CSS/JS tabbed editor with regex highlighting
│       │   ├── LivePreview.tsx          # Responsive iframe preview (desktop/tablet/mobile) & TestConsole
│       │   ├── BadgeCelebrationModal.tsx# Chapter completion celebration modal
│       │   ├── Reveal.tsx               # Scroll reveal & parallax motion components
│       │   └── ui.tsx                   # Atomic UI components (Button, Pill, ProgressBar, RichText, etc.)
│       ├── content/
│       │   ├── index.ts                 # 12-module, 60-challenge CURRICULUM registry
│       │   ├── modules-01-03.ts         # HTML Foundations & Content banks
│       │   ├── modules-forms.ts         # HTML Forms & Tables bank
│       │   ├── modules-metadata.ts      # HTML Metadata, ARIA & Capstone bank
│       │   ├── modules-04-05.ts         # CSS Selectors & Box Model core banks
│       │   ├── modules-css-flow.ts      # CSS Flow, Typography & Surfaces bank
│       │   ├── modules-css-layout.ts    # CSS Grid Areas, Positioning & Pseudo-elements bank
│       │   ├── modules-css-modern.ts    # CSS Custom Properties, Motion, Responsive & Capstone bank
│       │   ├── js-base.ts               # Shared HTML/CSS scaffolding for JS lessons
│       │   ├── modules-js-fundamentals.ts
│       │   ├── modules-js-functions.ts
│       │   ├── modules-js-dom.ts
│       │   └── modules-js-modern.ts
│       ├── lib/
│       │   ├── api.ts                   # Typed /api client with automatic Supabase token refresh
│       │   ├── badges.ts                # 12 module achievement badges
│       │   ├── celebration.ts           # Badge celebration tracking
│       │   ├── highlight.ts             # Lightweight HTML/CSS/JS syntax tokenizer
│       │   ├── runner.ts                # buildDocument() & postMessage sandbox runner
│       │   ├── sandbox.ts               # Sandboxed console, storage, error & fetch fixture prelude
│       │   ├── sound.ts                 # Optional Web Audio API celebration chime
│       │   ├── stats.ts                 # Progress aggregations, streaks, sequential unlock checks
│       │   ├── store.tsx                # StoreProvider: Supabase/API sync + local demo fallback
│       │   ├── supabase.ts              # Browser Supabase client & URL callback parser
│       │   ├── sync-queue.ts            # Durable localStorage write-ahead retry queue
│       │   ├── test-utils.ts            # In-sandbox DOM/CSSOM/JS assertion runtime
│       │   └── types.ts                 # Frontend curriculum & TestContext types
│       └── pages/
│           ├── Landing.tsx              # Public landing page
│           ├── AuthPage.tsx             # Sign in, Sign up & Demo account access
│           ├── Pricing.tsx              # Free vs Pro plan switcher
│           ├── Progress.tsx             # Student Dashboard (heatmap, badges, stats) & Roadmap
│           └── Workspace.tsx            # Split-screen IDE, instructions, preview & test console
│
├── apps/api/                            # @codecraft/api (Fastify + Drizzle backend)
│   ├── Dockerfile                       # Multi-stage production Alpine image with tini & healthcheck
│   ├── drizzle.config.ts                # Drizzle Kit config (uses DIRECT_DATABASE_URL)
│   ├── drizzle/                         # SQL migrations (schema + RLS policies)
│   ├── src/
│   │   ├── index.ts                     # Server startup & graceful SIGINT/SIGTERM shutdown
│   │   ├── app.ts                       # Fastify factory (redaction, validation, auth, routes)
│   │   ├── config/env.ts                # Environment parsing & credential redaction
│   │   ├── auth/                        # JWKS resolver, JWT verification service, Fastify plugin
│   │   ├── db/
│   │   │   ├── client.ts                # Postgres connection pool & Drizzle instance
│   │   │   ├── health.ts                # Live SELECT 1 health probe
│   │   │   ├── verify.ts                # Database connectivity verification script
│   │   │   └── schema/                  # profiles, progress, completions, drafts, activity, runs
│   │   ├── errors/                      # Standardized ApiError & Fastify error handler
│   │   ├── learning/                    # LearningRepository & transactional persistence
│   │   ├── routes/                      # health.ts (/health) & me.ts (/me/*)
│   │   └── validation/                  # Zod schemas & Fastify validator compiler
│   └── test/                            # Unit & integration tests (*.test.ts, me.integration.test.ts)
│
├── tests/                               # Playwright end-to-end, curriculum & visual suites
│   ├── curriculum/curriculum.spec.ts    # Validates all 60 starters/solutions in dev & prod builds
│   ├── e2e/                             # Auth recovery, celebration animations & API sync specs
│   ├── visual/visual-baseline.spec.ts   # Multi-viewport visual regression suite
│   ├── visual-baseline/                 # Baseline screenshots (desktop/tablet/mobile)
│   └── fixtures/                        # Browser setup & Sarah demo fixtures
│
├── load-tests/                          # k6 authenticated load test suite
│   ├── k6-authenticated.js              # 100-VU mixed read/write scenario with RS256 tokens
│   ├── auth-server.mjs                  # Local JWKS test issuer
│   ├── setup-perf-db.mjs                # Perf user & token seeding
│   └── results/baseline-summary.json
│
├── docs/                                # Architecture audits, curriculum mapping & step logs
└── stitch_interactive_code_learning_platform/
    └── metallic_chic_devstudio/DESIGN.md
```

---

## 5. Curriculum Structure

CodeCraft includes **12 sequential modules** totaling **60 hands-on challenges**, **269 automated assertions**, and **2,800 XP** (5 challenges per module):

| # | Module ID | Module Title | Level | XP | Challenges | Focus Concepts |
|:---:|:---|:---|:---:|:---:|:---:|:---|
| **01** | `html-foundations` | HTML Foundations | Beginner | 150 | 5 | `<!DOCTYPE html>`, `lang`, `<head>`, `<header>`, `<main>`, `<footer>`, heading outline, `<strong>`, `<em>`, `<blockquote>` |
| **02** | `html-content` | HTML Content, Links & Media | Core | 150 | 5 | Nested `<ul>`/`<ol>`, `<dl>`/`<dt>`/`<dd>`, `<nav>` anchors, `rel="noopener"`, `mailto:`/`tel:`, `<img>` + `<figure>`/`<figcaption>` |
| **03** | `html-forms` | HTML Forms & Interactive Elements | Core | 200 | 5 | `<video>`/`<audio>`, semantic `<table>`, `<label>`, native input validation, `<select>`, `<textarea>`, `<fieldset>` |
| **04** | `html-metadata` | HTML Metadata, Accessibility & Capstone | Core | 250 | 5 | `<details>`/`<dialog>`, SEO & Open Graph `<meta>`, ARIA roles/states, `<picture>`/`srcset`, HTML Landing Page Capstone |
| **05** | `css-selectors` | CSS Selectors & Fundamentals | Intermediate | 250 | 5 | Element/class/ID selectors, combinators (`>` vs descendant), specificity, `:hover`/`:focus-visible` |
| **06** | `box-model` | The CSS Box Model & Flow | Intermediate | 250 | 5 | `box-sizing: border-box`, padding/margin, `margin: 0 auto`, `display` modes, `rem` type scale, borders & shadows |
| **07** | `css-layout` | CSS Layout Systems | Intermediate | 250 | 5 | Flexbox alignment & `gap`, CSS Grid (`repeat`, `fr`), `grid-template-areas`, `position` & `z-index`, `::before`/`::after` |
| **08** | `css-modern` | CSS Motion, Responsive & Modern | Intermediate | 300 | 5 | `:root` custom properties, `transition` & `transform`, `@keyframes`, mobile-first `@media`, `clamp()`, `@container`, `:has()` |
| **09** | `js-fundamentals` | JavaScript Fundamentals | Beginner | 200 | 5 | Script wiring, `let`/`const`, template literals, operators, conditionals, `for…of` loops |
| **10** | `js-functions` | Functions and Data Structures | Intermediate | 250 | 5 | Functions, lexical scope & closures, `map`/`filter`/`reduce`, `Object.keys`, destructuring & spread |
| **11** | `js-dom` | DOM and Browser Interaction | Intermediate | 250 | 5 | `querySelector`, `addEventListener`, `FormData`, `createElement`, interactive state-driven DOM app |
| **12** | `js-modern` | Modern JavaScript | Intermediate | 300 | 5 | `try`/`catch`, `JSON` + `localStorage`, Promises & `async`/`await`, `fetch` API, final interactive tracker project |

### Progression & Gamification
- **Sequential Unlocks**: Module 01 starts unlocked. Each subsequent module (`02`–`12`) unlocks once all 5 challenges in the previous module reach 100% assertion mastery (`isModuleUnlocked` in [`stats.ts`](file:///C:/Users/HP/learning-platform/apps/web/src/lib/stats.ts)).
- **Chapter Badges**: Completing any module awards its corresponding badge (e.g., *HTML Architect*, *Layout Engineer*, *Async Architect* from [`badges.ts`](file:///C:/Users/HP/learning-platform/apps/web/src/lib/badges.ts)) with a celebration modal and optional Web Audio chime.

---

## 6. Sandboxed Execution & Assertion Engine

### Execution Flow ([`runner.ts`](file:///C:/Users/HP/learning-platform/apps/web/src/lib/runner.ts) & [`sandbox.ts`](file:///C:/Users/HP/learning-platform/apps/web/src/lib/sandbox.ts))
1. **Document Assembly (`buildDocument`)**: Injects user CSS inside `<style id="codecraft-user-css">`, prepends the sandbox prelude script, and appends user JS (safely escaping `</script` sequences) into either the user's full HTML document or a standard HTML5 wrapper.
2. **Opaque-Origin Iframe Mounting**: Creates an offscreen `<iframe>` with `sandbox="allow-scripts"` (intentionally omitting `allow-same-origin` so the frame runs on a `null` opaque origin isolated from the parent app).
3. **Nonce-Validated Handshake**: The in-frame harness posts `{ source: "codecraft-sandbox", type: "ready" }`. The parent responds with `{ source: "codecraft-parent", type: "run", nonce, html, css, js, assertions }`.
4. **Runtime Shims (`buildSandboxPrelude`)**:
   - Captures `console.log/info/warn/error/debug` into `ctx.logs`.
   - Captures `error` and `unhandledrejection` events into `ctx.errors`.
   - Provides in-memory `localStorage` and `sessionStorage` shims exposed via `ctx.storage` (since opaque origins block native storage).
   - Intercepts `window.fetch` for deterministic offline lesson fixtures (`https://api.codecraft.dev/lessons` and `https://api.codecraft.dev/profile`), returning real `Response` objects.
5. **Async Settle & Forced Layout**: Waits two macrotasks (`80ms`) for learner microtasks/timers, forces layout recalculation (`getBoundingClientRect()` / `offsetHeight`), evaluates synchronous or `Promise<boolean>` assertions against `TestContext`, posts verified results back, and removes the iframe.

### `TestContext` Capabilities ([`types.ts`](file:///C:/Users/HP/learning-platform/apps/web/src/lib/types.ts))
- **DOM & Content**: `doc`, `html`, `css`, `js`, `query(selector)`, `count(selector)`, `text(selector)`
- **CSSOM & Layout**: `style(selector, prop)`, `px(selector, prop)`, `hasRule(selector, prop?)`, `hasAtRule(name)`, `sameColor(actual, hex)`, `near(a, b, tolerance?)`
- **JS & Interaction**: `logs`, `errors`, `storage`, `click(selector)`, `input(selector, value)`, `submit(selector)`

---

## 7. Backend API, Database & Sync Architecture

### HTTP API ([`apps/api`](file:///C:/Users/HP/learning-platform/apps/api))
All `/me*` endpoints extract user identity exclusively from the verified JWT (`request.auth`); no user ID is ever accepted via URL params, query strings, or request bodies.

| Method & Path | Auth | Description |
| :--- | :---: | :--- |
| `GET /health` | Public | Runs live `SELECT 1` against PostgreSQL; returns `200 { status: "ok", database: "up" }` or `503 database_unavailable` |
| `GET /health/config` | Public | Reports whether required persistence/auth configuration is present (`configured`/`missing` only; no URLs or secrets). Returns `200` when healthy or `503` `degraded`. |
| `GET /me` | Bearer JWT | Fetches (or provisions) the learner's profile, progress snapshot, and saved challenge drafts |
| `PATCH /me` | Bearer JWT | Updates subscription tier (`"free"` \| `"pro"`) |
| `PUT /me/time` | Bearer JWT | Persists cumulative workspace `seconds` (monotonic/absolute) |
| `POST /me/runs` | Bearer JWT | Records a test run idempotently via `runId`, updating `progress`, `completions`, daily `activity`, and `runs` |
| `PUT /me/drafts/:challengeId` | Bearer JWT | Upserts HTML, CSS, and optional JS draft for a challenge |
| `DELETE /me/drafts/:challengeId` | Bearer JWT | Deletes a challenge draft (returns `204`) |

### PostgreSQL Schema & Migrations ([`apps/api/drizzle`](file:///C:/Users/HP/learning-platform/apps/api/drizzle))
Managed with Drizzle ORM (`0000_past_unus.sql` & `0001_nervous_wallop.sql`):
- **`profiles`**: User identity linked to Supabase `auth.users(id)` (`ON DELETE CASCADE`), `name`, `email`, `plan`, `is_guest`.
- **`progress`**: `runs`, `seconds`, `streak_best`, `solved` (`jsonb`), `completed` (`jsonb`).
- **`completions`**: Per-challenge completion timestamps `(user_id, challenge_id)`.
- **`drafts`**: Per-challenge editor state (`html`, `css`, `js`).
- **`activity`**: Daily run counts `(user_id, date)` for streaks and heatmaps.
- **`runs`**: Chronological run execution records (`passed`, `total`, `duration_ms`).
- **Row-Level Security**: RLS is enabled on all 6 tables with per-user `auth.uid()` policies.

### Client Write-Ahead Sync Queue ([`sync-queue.ts`](file:///C:/Users/HP/learning-platform/apps/web/src/lib/sync-queue.ts))
- Mutations (`run`, `time`, `draft`, `draft-reset`, `plan`) are applied optimistically to React Query cache and persisted to `codecraft.sync-queue.v1` before network dispatch.
- Coalesces redundant pending writes (e.g., latest `draft` or `time` replaces older pending ones) while preserving distinct `run` operations.
- Automatically flushes on initial load, `online` events, tab `visibilitychange`, and a 30-second interval.

---

## 8. Application Routes & Navigation Matrix

| Route | Component | Access | Description |
| :--- | :--- | :---: | :--- |
| `/` | `Landing` | Public | Marketing showcase, interactive teaser, curriculum overview, testimonials, FAQ |
| `/auth` | `AuthPage` | Public | Email/password sign-in, sign-up (with email confirmation support), and demo account access |
| `/pricing` | `Pricing` | Public | Free vs Pro plan comparison; updates plan when signed in |
| `/dashboard` | `Dashboard` | **Protected** | Progress overview, active streak, 28-day activity heatmap, badges, and next-challenge launcher |
| `/roadmap` | `Roadmap` | **Protected** | 12-module track with sequential unlock states and per-challenge mastery status |
| `/workspace` | `Workspace` | **Protected** | Opens the learner's next incomplete challenge in an unlocked module |
| `/workspace/:challengeId` | `Workspace` | **Protected** | Opens a specific challenge IDE (redirects to `/roadmap` if the module is locked) |
| `*` | `Navigate` | Public | Redirects unknown routes to `/` |

---

## 9. Design System: "Metallic Chic DevStudio"

Defined in [`tailwind.config.js`](file:///C:/Users/HP/learning-platform/apps/web/tailwind.config.js) and [`DESIGN.md`](file:///C:/Users/HP/learning-platform/stitch_interactive_code_learning_platform/metallic_chic_devstudio/DESIGN.md):
- **Surface Tones**: `#fcf8ff` (surface), `#f7f1fe` (low), `#f1ecf9` (container), `#ebe6f3` (high), `#1c1a23` (on-surface).
- **Brand Accents**: Deep cobalt primary (`#233a87`), secondary (`#385bac`), tertiary (`#2e3f66`).
- **Dark Mode Editor Palette**: Base (`#131722`), Surface (`#1B2236`), Elevated (`#252D4A`), Chrome (`#0D101C`), Gutter (`#505a7a`).
- **Typography**: *Plus Jakarta Sans* (display/headers/pills), *Inter* (body), *JetBrains Mono* (code & test console).

---

## 10. Getting Started, Environment & Scripts

### Prerequisites
- **Node.js**: `v20.0.0` or higher (matches `apps/api/Dockerfile` and `@types/node`)
- **npm**: `v9.0.0` or higher (with npm workspaces support)
- **PostgreSQL & Supabase Project** *(optional)*: Required for authenticated cloud sync and running `apps/api`. Omit Supabase frontend vars to run in local/demo browser mode.

### Environment Variables

#### Frontend (`apps/web/.env.local` or root `.env.local`)
| Variable | Required | Default | Purpose |
| :--- | :---: | :--- | :--- |
| `VITE_SUPABASE_URL` *(or `NEXT_PUBLIC_SUPABASE_URL`)* | Required in production builds; optional in development | `""` | Supabase project URL for browser auth. In development, omitting it enables local/demo mode; production builds fail without it. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` *(or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`)* | Required in production builds; optional in development | `""` | Supabase publishable/anon key. Must not be a secret/service-role key. |
| `VITE_API_URL` | Optional | `/api` | API base URL used by `apps/web/src/lib/api.ts` |
| `VITE_API_PROXY_TARGET` *(or `API_PROXY_TARGET`)* | Optional | `http://127.0.0.1:4000` | Upstream Fastify target for Vite's `/api` dev/preview proxy |

#### Backend (`apps/api/.env.local` or root `.env.local`)
| Variable | Required | Default | Purpose |
| :--- | :---: | :--- | :--- |
| `DATABASE_URL` *(or `SUPABASE_DATABASE_URL` / `POSTGRES_URL`)* | Yes (runtime) | — | Pooled PostgreSQL connection string (`postgresql://...`) |
| `DIRECT_DATABASE_URL` *(or `DIRECT_URL`)* | For migrations | — | Direct PostgreSQL connection string for Drizzle Kit DDL/migrations |
| `SUPABASE_URL` *(or `NEXT_PUBLIC_SUPABASE_URL`)* | Yes (auth; required when `NODE_ENV=production`) | — | Used to derive JWKS URL and token issuer. Production startup fails if persistence/auth configuration is missing. |
| `SUPABASE_JWKS_URL` | Optional | `<SUPABASE_URL>/auth/v1/.well-known/jwks.json` | Explicit JWKS endpoint override |
| `SUPABASE_JWT_ISSUER` | Optional | `<SUPABASE_URL>/auth/v1` | Explicit JWT `iss` claim override |
| `SUPABASE_JWT_AUDIENCE` | Optional | `authenticated` | Expected JWT `aud` claim |
| `HOST` / `PORT` | Optional | `127.0.0.1` / `4000` | HTTP bind host and port |
| `NODE_ENV` / `LOG_LEVEL` | Optional | `development` / `info` | Runtime mode and Pino log level (`silent` in `test`) |
| `DB_MAX_CONNECTIONS`, `DB_IDLE_TIMEOUT_SECONDS`, `DB_CONNECT_TIMEOUT_SECONDS` | Optional | `10` / `20` / `10` | Postgres pool tuning. Set `DB_MAX_CONNECTIONS=3` on Vercel Functions. |
| `GROQ_API_KEY` | Optional (required for AI Tutor) | — | **Server-side only** Groq API key from [console.groq.com/keys](https://console.groq.com/keys). Never prefix with `VITE_`. |
| `GROQ_MODEL` | Optional | `openai/gpt-oss-20b` | Configurable Groq chat model (e.g. `openai/gpt-oss-20b`, `openai/gpt-oss-120b`). |
| `AI_TIMEOUT_MS` | Optional | `25000` | Upstream Groq request timeout in milliseconds (max `120000`). |
| `AI_FREE_DAILY_LIMIT` | Optional | `5` | Daily AI Tutor request quota per Free-plan user (resets at midnight UTC). |
| `AI_PRO_DAILY_LIMIT` | Optional | `50` | Daily AI Tutor request quota per Pro-plan user (resets at midnight UTC). |
| `AI_RATE_LIMIT_PER_MINUTE` | Optional | `10` | Per-user burst rate limit for `/ai/chat` and `/ai/review`. |

#### AI Tutor (Groq Only)
CodeCraft Buddy connects exclusively to Groq's OpenAI-compatible Chat Completions endpoint (`https://api.groq.com/openai/v1/chat/completions`) from the Fastify backend:
- Copy `GROQ_API_KEY` (and optional `GROQ_MODEL`) from [`.env.example`](file:///C:/Users/HP/web-learning-platform/.env.example) into `apps/api/.env.local`.
- Never put `GROQ_API_KEY` in `apps/web/.env.local` or prefix it with `VITE_`.
- When `GROQ_API_KEY` is omitted, the UI shows a friendly unavailable state and never returns fake responses.
- Groq free-tier rate limits (`429`) are handled gracefully with `Retry-After` propagation and automatic daily-quota refunds so upstream errors never consume user quota.
- **Review My Code** (`/ai/review` and `mode: "review"` on `/ai/chat`) remains Pro-only and is enforced server-side.

### Common Commands (from repository root)

```bash
# 1. Install all workspace dependencies
npm install

# 2. Build the shared package first (required before API or web builds)
npm run build:shared

# 3. Run development servers (in separate terminals)
npm run dev       # Starts Vite frontend at http://127.0.0.1:5173
npm run dev:api   # Starts Fastify API at http://127.0.0.1:4000 (tsx watch)

# 4. Typecheck all workspaces (@codecraft/shared, @codecraft/web, @codecraft/api)
npm run typecheck

# 5. Production build & preview
npm run build        # Builds @codecraft/shared and @codecraft/web
npm run build:api    # Compiles @codecraft/api to apps/api/dist
npm run build:vercel # Builds shared + API + web for the single Vercel project
npm run start:api    # Runs node apps/api/dist/index.js
npm run preview      # Previews @codecraft/web at http://127.0.0.1:4173
```

### Vercel Deployment (Single Project)

One Vercel project serves the Vite frontend at `/` and the Fastify API at `/api/*` through `api/index.ts`. `vercel.json` routes `/api/*` to the Fastify function (and strips the `/api` prefix) and sends other non-asset paths to `/index.html`. Local `npm run dev:api` and the Docker image still use `apps/api/src/index.ts`.

- **Build command:** `npm run build:vercel`
- **Output directory:** `apps/web/dist`
- **Function entrypoint:** `api/index.ts`
- **Frontend build variables:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (leave `VITE_API_URL` unset for same-origin `/api`)
- **API runtime variables:** `DATABASE_URL`, `SUPABASE_URL` (or `SUPABASE_JWKS_URL` and `SUPABASE_JWT_ISSUER`), optional `SUPABASE_JWT_AUDIENCE`, plus server-only `GROQ_API_KEY` and optional `GROQ_MODEL` (default `openai/gpt-oss-20b`) in Vercel **Preview** and **Production** environment variables. Keep `BILLING_ENABLED=false` until real payments are integrated.
- **Admin plan management (grant/revoke Pro without billing):**
  Self-service plan upgrades (`PATCH /me`) stay disabled while `BILLING_ENABLED=false`. Use the server-side admin CLI with direct DB credentials (never exposed over HTTP):
  ```bash
  npm run admin:set-plan -w @codecraft/api -- learner@example.com pro
  npm run admin:set-plan -w @codecraft/api -- learner@example.com free
  ```
- **Serverless database pool:** set `DB_MAX_CONNECTIONS=3`
- **Supabase Auth redirect URL:** add `https://<your-domain>/auth`

Public API URLs on Vercel are same-origin: `/api/health`, `/api/health/config`, `/api/me`, `/api/me/time`, `/api/me/runs`, and `/api/me/drafts/:challengeId`.

```bash
# Test the single Vercel project locally without login or deployment
npx vercel@latest dev --local --listen 127.0.0.1:3000
```

### Database & Docker Commands

```bash
# Verify PostgreSQL connectivity from apps/api
npm run db:verify -w @codecraft/api

# Push/migrate schema using DIRECT_DATABASE_URL (never pooled DATABASE_URL)
npx drizzle-kit migrate --config apps/api/drizzle.config.ts

# Build and run the API container from the monorepo root
docker build -f apps/api/Dockerfile -t codecraft-api .
docker run --rm -p 4000:4000 -e DATABASE_URL=... -e SUPABASE_URL=... codecraft-api
```

### Demo Credentials (Local / Fallback Mode)
- **Demo Account**:
  - **Email**: `sarah@codecraft.dev`
  - **Password**: `codecraft`
  - **Preloaded State**: Modules 1–3 completed, partial Module 4, 7-day streak, 52 runs, Pro plan.
- **One-Click Demo Access**: Available on `/auth` via **"Explore the demo account (Sarah M.)"** (runs locally in browser `localStorage`).

---

## 11. Testing & Verification Suites

| Suite | Command | Scope |
| :--- | :--- | :--- |
| **Shared Unit Tests** | `npm run test:shared` | Shared contracts, constants, and streak calculations |
| **Web Unit Tests** | `npm run test:web` | Frontend configuration validation and sync-queue retry rules |
| **API Unit Tests** | `npm run test:api` | Auth/JWKS, error contracts, Zod validation, health & `/me` routes |
| **API DB Integration** | `npm run test:api:integration` | Live PostgreSQL repository & transaction tests (`me.integration.test.ts`) |
| **Curriculum Suite (Dev)** | `npm run test:curriculum` | Verifies 12 modules / 60 challenges, starters fail, and all 60 solutions pass |
| **Curriculum Suite (Prod)** | `npm run test:curriculum:prod` | Builds `@codecraft/web` and validates all 20 JS solutions in the minified preview build |
| **E2E Sync & Auth** | `npm run test:e2e:sync` | Browser tests for auth recovery, celebration modals, and API sync persistence |
| **Visual Regression** | `npm run test:visual` | Playwright screenshot checks across routes and desktop/tablet/mobile viewports |
| **Authenticated Load Test** | `k6 run load-tests/k6-authenticated.js` | 100 concurrent VUs (80 reads / 20 writes) with real RS256 JWKS-signed tokens |

---

## 12. Project Metadata

- **Project**: CodeCraft
- **Version**: `1.0.0`
- **Workspaces**: `@codecraft/web`, `@codecraft/api`, `@codecraft/shared`
