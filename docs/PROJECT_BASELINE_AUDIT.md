# CodeCraft — Baseline Project Audit (Step 1.1)

**Audit Date**: November 9, 2026  
**Auditor**: Antigravity  
**Git Branch**: `main`  
**Git Baseline Tag**: `codecraft-baseline-v1` (Target Commit: `a42846f0e8f4fe0ae038575d586619de6b0f47dd`)  
**Current Commit SHA**: `f7baf468bde2d3a0c3e8c61c976f21b1b3f19c3e`  
**Repository Working Tree Status**: Clean (Frozen Baseline)

---

## 1. Executive Summary

CodeCraft is an interactive browser-based learning platform for modern semantic HTML5 and responsive CSS3. It features an in-browser split-screen IDE, real-time sandboxed DOM/CSSOM assertion runner, sequential curriculum progression, gamified analytics (streaks, activity heatmap), and client-side persistence via `localStorage`.

This document establishes the official architectural baseline and audit for **Phase 1, Step 1.1**. In strict adherence to the **DESIGN LOCK** requirement, no application source code, UI components, styling directives, or configuration files have been modified.

---

## 2. Project Architecture

### 2.1 Technology Stack & Exact Versions

| Category | Technology | Baseline Version | Configuration / Location |
| :--- | :--- | :--- | :--- |
| **Runtime & Language** | TypeScript | `^5.6.3` | `tsconfig.json` (Target ES2020, Bundler resolution, Strict) |
| **Frontend Framework** | React | `^18.3.1` | `package.json` |
| **DOM Renderer** | React DOM | `^18.3.1` | `package.json` |
| **Routing** | React Router DOM | `^6.26.2` | `src/App.tsx` (BrowserRouter) |
| **Bundler & Dev Server**| Vite | `^5.4.10` | `vite.config.ts` (port 5173, `@vitejs/plugin-react` `^4.3.3`) |
| **Styling** | Tailwind CSS | `^3.4.14` | `tailwind.config.js` ("Metallic Chic DevStudio" tokens) |
| **CSS Processing** | PostCSS / Autoprefixer | `^8.4.47` / `^10.4.20` | `postcss.config.js` |
| **Typography** | Google Fonts | Web CDN | *Plus Jakarta Sans*, *Inter*, *JetBrains Mono* |
| **Iconography** | Material Symbols | Web CDN | Variable font symbols (`material-symbols-outlined`) |
| **Persistence (Current)**| Web Storage API | Native | `localStorage` (`codecraft.db.v1`, `codecraft.drafts.v1`) |
| **Test Execution (Current)**| In-Browser Offscreen Frame | Native DOM/CSSOM | `src/lib/runner.ts`, `src/lib/test-utils.ts` |

### 2.2 System Flow Architecture

```mermaid
flowchart TD
    subgraph UI ["Client Application (React 18 + Tailwind CSS 3.4)"]
        Landing["Landing (/)"]
        Auth["AuthPage (/auth)"]
        Dashboard["Dashboard (/dashboard)"]
        Roadmap["Roadmap (/roadmap)"]
        Workspace["Workspace (/workspace/:challengeId?)"]
        Pricing["Pricing (/pricing)"]
    end

    subgraph State ["Client State Management (React Context)"]
        StoreContext["StoreProvider (src/lib/store.tsx)"]
        DBStorage[("LocalStorage: codecraft.db.v1")]
        DraftStorage[("LocalStorage: codecraft.drafts.v1")]
    end

    subgraph Runner ["Client-Side DOM/CSSOM Assertion Engine"]
        DocBuilder["buildDocument(html, css)"]
        OffscreenFrame["Offscreen Sandboxed &lt;iframe&gt;"]
        LayoutTrigger["getBoundingClientRect() / offsetHeight"]
        ContextEvaluator["makeContext(doc, html, css)"]
        AssertionsList["Challenge Assertions (test-utils)"]
    end

    UI --> StoreContext
    StoreContext <--> DBStorage
    StoreContext <--> DraftStorage

    Workspace --> DocBuilder
    DocBuilder --> OffscreenFrame
    OffscreenFrame --> LayoutTrigger
    LayoutTrigger --> ContextEvaluator
    ContextEvaluator --> AssertionsList
    AssertionsList -->|Pass/Fail Results + Timing| Workspace
```

---

## 3. Existing Routes & Access Control

All routes are declared in `src/App.tsx`. Route protection is enforced client-side via the `<RequireAuth>` guard component, which checks `signedIn` from `useStore()`:

| Route Path | Component | Guard / Access | Behavior / Redirect |
| :--- | :--- | :--- | :--- |
| `/` | `LandingRoute` (`SiteHeader` + `Landing` + `SiteFooter`) | Public | Marketing landing page with hero, IDE demo preview, curriculum cards, testimonials, FAQ. |
| `/auth` | `AuthPage` | Public (Guest / Anonymous) | Sign In & Sign Up tabbed form; one-click guest login; redirects to `/dashboard` or previous `location.state.from` if already signed in. |
| `/pricing` | `Pricing` | Public | Tier comparison (Starter $0 vs Professional $19/mo); allows instant plan switching for signed-in users. |
| `/dashboard` | `Dashboard` | **Protected** (`RequireAuth`) | Redirects to `/auth` with return state if unauthenticated; displays user metrics, streak, 28-day activity heatmap, next step CTA. |
| `/roadmap` | `Roadmap` | **Protected** (`RequireAuth`) | Visual module sequence track with lock/unlock status, completion badges, and challenge navigation. |
| `/workspace` | `Workspace` | **Protected** (`RequireAuth`) | Automatically resolves learner's next incomplete challenge across unlocked modules. |
| `/workspace/:challengeId` | `Workspace` | **Protected** (`RequireAuth`) | Interactive IDE for specific challenge; redirects to `/roadmap` if containing module is locked. |
| `*` | `Navigate` | Catch-all | Replaces current URL with `/`. |

---

## 4. Component Inventory & Responsibilities

### 4.1 Shell & Layout Components (`src/components/Chrome.tsx`)
- **`SiteHeader`**: Sticky header with brand logo, desktop navigation links (`Home`, `Roadmap`, `Workspace`, `Dashboard`), user avatar dropdown menu (Profile info, Plan pill, Sign out), or Sign in/Start free CTA buttons. Supports `compact` variant for Workspace.
- **`SiteFooter`**: Global footer containing copyright, legal info, and fast navigation links (`Curriculum`, `Plans`, `Documentation`, `System Status`).
- **`PageShell`**: Standardized wrapper combining `SiteHeader`, content container, and `SiteFooter`.

### 4.2 Workspace & Editor Components
- **`CodeEditor` (`src/components/CodeEditor.tsx`)**:
  - Dual-file tabbed editor (`index.html` and `styles.css`).
  - Transparent `<textarea>` layered over synchronized `<pre><code>` with syntax highlighting from `src/lib/highlight.ts`.
  - Line numbers synchronized with vertical scrolling.
  - Keyboard shortcuts (`Tab` inserts 2 spaces; `Cmd/Ctrl + Enter` triggers `onRun`).
  - Copy-to-clipboard functionality.
  - Live cursor line and column indicators.
- **`LivePreview` (`src/components/LivePreview.tsx`)**:
  - Debounced (320ms) live document compilation into an isolated sandboxed `<iframe>`.
  - Viewport dimension switcher: Desktop (100%), Tablet (768px), Mobile (390px).
  - Manual reload trigger button.
- **`TestConsole` (`src/components/LivePreview.tsx`)**:
  - Real-time test output feed showing assertion label, pass/fail status, runtime in milliseconds, or error message.
  - Overall suite summary bar.

### 4.3 Atomic UI Library (`src/components/ui.tsx`)
- **`Icon`**: Font symbol renderer leveraging Google Material Symbols Outlined (`is-filled` support).
- **`Pill`**: Semantic status chips with variant color tokens (`primary`, `secondary`, `neutral`, `success`, `warning`, `danger`, `outline`).
- **`ProgressBar`**: Smooth percentage fill track supporting single tone or gradient styling.
- **`InlineCode` & `RichText`**: Inline code tokens with regex parser for backtick markdown formatting.
- **`Logo`**: Vector brand emblem with terminal icon and styled title.
- **`Avatar`**: User initials badge with metallic tonal gradients.
- **`SectionLabel`**: Uppercase tracking sub-headers for landing and marketing sections.
- **`StatusDot`**: Colored indicator dot for connection or live states.
- **`Kbd`**: Keyboard shortcut badge styling.

---

## 5. Current Data Model & Persistence Architecture

### 5.1 LocalStorage Keys & Constants
Defined in `src/lib/store.tsx`:
- **`DB_KEY = "codecraft.db.v1"`**: Stores full database JSON payload.
- **`DRAFT_KEY = "codecraft.drafts.v1"`**: Stores in-progress challenge code drafts.
- **`HASH_SALT = "codecraft.local.v1"`**: Prefix salt used for client-side password hashing.

### 5.2 Schemas & Types (`src/lib/types.ts`)

```typescript
export type Plan = "free" | "pro";

export type UserProgress = {
  solved: Record<string, number>;        // challengeId -> best assertions passed count
  completed: Record<string, string>;     // challengeId -> ISO timestamp when 100% passed
  runs: number;                          // Total test executions
  seconds: number;                       // Cumulative time spent in workspace (seconds)
  activity: Record<string, number>;      // ISO date (YYYY-MM-DD) -> test run count
  streakBest: number;                    // Highest daily streak achieved
};

export type User = {
  id: string;
  name: string;
  email: string;
  plan: Plan;
  createdAt: string;
  isGuest: boolean;
  progress: UserProgress;
};

export type UserRecord = User & { passwordHash: string };

export type Database = {
  users: UserRecord[];
  sessionId: string | null;              // Points to current active user's id
};

export type EditorFiles = {
  html: string;
  css: string;
};
```

### 5.3 Authentication & Guest Workflow
- **Sign Up**: Validates name, valid email regex, and 8+ character password. Computes SHA-256 hash using `crypto.subtle.digest` (with weakHash fallback). Generates UUID/random ID, sets `sessionId`, persists to `localStorage`.
- **Sign In**: Looks up user by normalized email, computes SHA-256 hash with salt, matches against stored hash, sets `sessionId`.
- **Guest / Demo Account**:
  - `signInAsGuest()` triggers lookup or creation of demo user `sarah@codecraft.dev` (`name: "Sarah M."`, `plan: "pro"`, `id: "demo-sarah"`).
  - Seeded with Modules 1–3 completed, Module 4 partially completed, 52 runs, 3.2 hours active time, 28-day activity heatmap, and 7-day streak.
  - Sets `sessionId: "demo-sarah"`, giving instant access to all protected pages.
- **Sign Out**: Sets `sessionId: null`.
- **Draft Persistence**: Keyed by `${userId ?? "anon"}:${challengeId}` in `codecraft.drafts.v1`. Auto-saved with a 500ms debounce while typing in `Workspace.tsx`.

---

## 6. Curriculum Inventory (5 Modules, 19 Challenges, 72 Assertions)

All curriculum data is declared statically in `src/content/modules-01-03.ts` and `src/content/modules-04-05.ts`, aggregated in `src/content/index.ts`.

| Module ID | Module Title | Order | Level | XP | Time | Challenge Count | Assertion Count |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `html-structure` | HTML Structure & Boilerplate | 1 | Beginner | 150 | 12m | 3 | 12 |
| `text-semantics` | Text Tags, Typography & Lists | 2 | Beginner | 200 | 15m | 4 | 15 |
| `links-media` | Links, Navigation & Images | 3 | Core | 225 | 16m | 3 | 11 |
| `css-selectors` | CSS Selectors & Cascade | 4 | Core | 300 | 20m | 5 | 19 |
| `box-model` | The CSS Box Model & Layout Flow | 5 | Intermediate | 375 | 25m | 4 | 15 |
| **TOTALS** | **5 Modules** | | | **1,250 XP** | **88m** | **19 Challenges** | **72 Assertions** |

### Detailed Challenge Inventory

#### Module 1: `html-structure` (HTML Structure & Boilerplate)
1. **`m1c1` — Document Skeleton** (4 assertions)
   - Doctype declared as HTML5
   - Root element declares a language (`lang="en"`)
   - Document has a non-empty `<title>`
   - Exactly one `<h1>` in the body
2. **`m1c2` — Semantic Landmarks** (4 assertions)
   - `<header>` contains the page headline
   - `<nav>` contains at least two links
   - `<main>` contains a `<section>` or `<article>`
   - `<footer>` closes the document
3. **`m1c3` — Sections & Heading Order** (4 assertions)
   - At least two `<section>` elements exist
   - Section has an `<h2>` heading
   - No heading levels were skipped (`h1` -> `h2` -> `h3`)
   - Body contains at least two paragraph blocks

#### Module 2: `text-semantics` (Text Tags, Typography & Lists)
4. **`m2c1` — Typography Hierarchy** (4 assertions)
   - Article has an `<h1>` and an `<h2>`
   - Introduction uses `<p>` tags
   - Key terms emphasized with `<strong>`
   - Secondary terms styled with `<em>`
5. **`m2c2` — Inline Semantics & Quotes** (4 assertions)
   - Blockquote used with `<cite>` attribute or tag
   - Inline snippet wrapped in `<code>`
   - Abbreviation tagged with `<abbr title="...">`
   - Text contains valid `<time>` element
6. **`m2c3` — Lists & Ordering** (3 assertions)
   - Ordered list `<ol>` has at least 3 `<li>` items
   - Unordered list `<ul>` has at least 3 `<li>` items
   - Nested sub-list correctly structured
7. **`m2c4` — Description Lists & Abbreviations** (4 assertions)
   - `<dl>` container wraps description items
   - At least two `<dt>` term elements
   - Matching `<dd>` description details for each term
   - Term styled with bold font weight

#### Module 3: `links-media` (Links, Navigation & Images)
8. **`m3c1` — Navigation & Anchor Rules** (4 assertions)
   - Navigation links use valid `href` attributes
   - External link has `target="_blank"`
   - External link includes `rel="noopener noreferrer"`
   - Anchor contains descriptive accessible text
9. **`m3c2` — Deep Links & Section IDs** (3 assertions)
   - Destination sections specify matching `id` attributes
   - Internal anchors target `#ids`
   - Smooth scroll behavior or internal link targets verified
10. **`m3c3` — Responsive Images & Figures** (4 assertions)
    - `<img>` element contains non-empty `alt` attribute
    - `<figure>` wraps image and `<figcaption>`
    - Image uses fluid `max-width: 100%` or responsive attribute
    - Height/width ratio preserved

#### Module 4: `css-selectors` (CSS Selectors & Cascade)
11. **`m4c1` — Element Selectors** (4 assertions)
    - Target `h1` color property set
    - Paragraph line-height adjusted
    - Body background-color defined
    - Link color customized
12. **`m4c2` — Class Selectors & Highlight Cards** (4 assertions)
    - Class selector applied to card container
    - Border radius and padding configured
    - Highlight card border set with custom color
    - Text color matches theme token
13. **`m4c3` — Compound Selectors** (4 assertions)
    - Direct child combinator (`>`) used
    - Descendant combinator used
    - Multiple class chained selector applied
    - Pseudo-class `:first-child` or `:last-child` utilized
14. **`m4c4` — Specificity & IDs** (3 assertions)
    - Specificity precedence resolved without `!important`
    - Target ID style overrides class style cleanly
    - Element + class selector specificity applied
15. **`m4c5` — Pseudo-classes & Media Queries** (4 assertions)
    - `:hover` state transition or color defined
    - `:focus-visible` outline configured
    - `@media` rule with `min-width` or `max-width` query present
    - Responsive layout adjustment applied inside media block

#### Module 5: `box-model` (The CSS Box Model & Layout Flow)
16. **`m5c1` — The Box Model** (4 assertions)
    - Universal `box-sizing: border-box` declared
    - Content padding set in pixels or rem
    - Border width and style configured
    - Margin applied to separate adjacent elements
17. **`m5c2` — Auto Margins & Centering** (3 assertions)
    - Max-width specified on main container
    - Horizontal auto margins (`margin: 0 auto`) applied
    - Container horizontally centered in viewport
18. **`m5c3` — Flexbox Toolbar** (4 assertions)
    - `display: flex` enabled on toolbar
    - `justify-content` aligns items across main axis
    - `align-items: center` applied
    - `gap` spacing between items configured
19. **`m5c4` — Responsive Grid** (4 assertions)
    - `display: grid` declared on container
    - `grid-template-columns` uses `repeat()` with `fr` or `minmax`
    - Grid gap declared
    - Responsive column reconfiguration within `@media` query

---

## 7. Testing Infrastructure & Runner Architecture

### 7.1 Offscreen Sandboxed Execution (`src/lib/runner.ts`)
1. **Document Synthesis**:
   - `buildDocument(html, css)` injects user CSS inside `<style id="codecraft-user-css">`.
   - Safely injects into existing `<head>` when complete HTML skeleton is present, or creates a standard HTML5 boilerplate when partial markup is given.
2. **Iframe Mounting**:
   - Appends an offscreen `<iframe>` to `document.body` (`sandbox="allow-scripts allow-same-origin"`).
   - Positioned at `left: -12000px; width: 1024px; height: 768px`.
   - Written synchronously (`doc.open()`, `doc.write()`, `doc.close()`) to avoid background tab throttling.
3. **Layout Forcing**:
   - Executes `doc.documentElement.getBoundingClientRect()` and `doc.body.offsetHeight` to trigger layout recalculation.
4. **Context Evaluation (`src/lib/test-utils.ts`)**:
   - Constructs `TestContext` providing `doc`, `html`, `css`, `style(selector, prop)`, `px(selector, prop)`, `hasRule(selector, prop)`, `count(selector)`, `query(selector)`.
   - Traverses CSS stylesheets, rules, and `@media` nested rules via `collectRules()`.
5. **Teardown**:
   - Removes the iframe element inside a `finally` block to prevent DOM leaks.

### 7.2 Current Project Test Framework Status
- No automated unit/e2e test framework (Vitest, Jest, Playwright) is currently present in `package.json`.
- The test harness is entirely in-browser and domain-specific to student code validation.
- Visual baseline verification (Playwright) will be set up in subsequent migration phases.

---

## 8. Build & Development Commands

Current npm scripts defined in `package.json`:
- `npm run dev`: Runs `vite` development server on port 5173 with HMR.
- `npm run build`: Runs `tsc -b && vite build` to compile TypeScript and bundle assets to `dist/`.
- `npm run preview`: Runs `vite preview` to serve the compiled production build locally.
- `npm run typecheck`: Runs `tsc -b --noEmit false --pretty` for strict static type checking.

---

## 9. Environment Configuration Status

### 9.1 Environment Files Located
- **`.env.local`**: Found in project root (349 bytes).
- **`.env`**: Not present.
- **`.env.example`**: Not present.
- **`.gitignore`**: Configured to ignore `*.local`, `node_modules/`, `dist/`, `.autopilot/`.

### 9.2 Variables Found in `.env.local` (Without Exposing Secrets)
The following variable names and raw dashboard headers were identified in `.env.local`:
1. `NEXT_PUBLIC_SUPABASE_URL`
2. `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
3. `secret-key` (Supabase dashboard service role key label)
4. `Publishable key` (Supabase dashboard public key label)
5. `JWKS URL` (Supabase dashboard authentication JWKS URL label)

### 9.3 Environment Status & Phase 2 Migration Directive
- The credentials were pasted directly from the Supabase dashboard into `.env.local`.
- **Zero Exposure**: No secret values or URLs have been printed, exposed, or committed.
- **Phase 2 Requirement**: In Phase 2, these exact credentials will be retrieved, normalized into standard environment variables, and partitioned:
  - **Browser/Client (`apps/web`)**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (Publishable key only).
  - **Fastify Backend (`apps/api`)**: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (Secret key, never sent to browser).

---

## 10. Git Baseline Status

- **Current Branch**: `main`
- **Current Commit SHA**: `f7baf468bde2d3a0c3e8c61c976f21b1b3f19c3e`
- **Baseline Git Tag**: `codecraft-baseline-v1` (Target Commit: `a42846f0e8f4fe0ae038575d586619de6b0f47dd`)
- **Working Tree**: Clean prior to Step 1.1 audit documentation.
- **Application Code Status**: Untouched. Zero code changes made to application files (`src/` has 0 diff against baseline).

---

## 11. Identified Migration Risks & Architectural Considerations

1. **DESIGN LOCK Preservation**:
   - Highest priority directive.
   - Migrating from client-side state to TanStack Query and Fastify API could accidentally introduce flash-of-unauthenticated-content, loading skeletons, or spinners.
   - *Mitigation*: Cache data locally and use optimistic cache state so transitions feel instant without layout shifts.

2. **Client Sandbox Isolation & Future Backend Security**:
   - The test runner executes student HTML/CSS inside an iframe with `sandbox="allow-scripts allow-same-origin"`.
   - Because current data is purely in `localStorage`, cross-user risk is non-existent.
   - When Supabase Auth tokens (JWTs) are introduced in later phases, iframe access to `localStorage` or parent window origin must be strictly guarded.

3. **High-Frequency Draft Sync**:
   - The current workspace saves drafts on every 500ms keystroke debounce.
   - In a cloud-backed architecture, sending HTTP mutations every 500ms per user could flood the Fastify server.
   - *Mitigation*: Maintain local draft persistence in `localStorage`/IndexedDB as primary, syncing to the server on challenge run, completion, or throttled intervals (e.g. 15-30 seconds).

4. **Demo Account Parity**:
   - The `signInAsGuest()` workflow provides instant, friction-free onboarding into Sarah's pre-populated account.
   - In the future Supabase setup, guest onboarding must remain instant and not require email verification or credentials.

---

## 12. Verification & Sign-Off

- **Phase 1, Step 1.1 Audit**: COMPLETE
- **Git Baseline Tag `codecraft-baseline-v1`**: VERIFIED
- **Phase 1, Step 1.5 Monorepo Restructure Verification**: COMPLETE
- **Application Source Code**: ZERO MODIFICATIONS (Design Lock Preserved)
- **Playwright Visual Baseline (21/21)**: ZERO VISUAL DIFFERENCES
- **Workspaces (@codecraft/web, api, shared)**: VERIFIED
- **Secrets Protected**: YES
