# CodeCraft — Interactive Code Learning Platform

> A browser-native, zero-backend interactive HTML5 & CSS3 learning environment with a real-time DOM/CSSOM assertion runner, split-screen IDE, gamified student roadmap, and local persistence.

---

## 1. Executive Summary & Purpose

**CodeCraft** is an open-source, client-side web application designed to teach modern semantic HTML5 and responsive CSS3 through hands-on deliberate practice. Instead of passive video lectures or quiz questions, learners interact with a split-screen IDE, write real code, view responsive live previews, and validate their solutions against automated DOM and CSSOM assertion suites running in an offscreen sandboxed browser context.

### Target Audience
- **Self-directed learners** seeking frictionless, browser-first frontend fundamentals without local tooling setup.
- **Bootcamps & educational cohorts** wanting structured micro-challenges with instant grading and streak analytics.
- **Engineers / LLMs evaluating frontend testbed architectures** looking for a zero-dependency, headless in-browser code grading harness.

### Key Highlights
- **100% Client-Side Architecture**: Requires zero backend infrastructure, external databases, or compilation servers; can be hosted statically on GitHub Pages, Vercel, Netlify, or Cloudflare Pages.
- **Ultra-Lean Dependency Footprint**: Production dependencies are strictly limited to `react`, `react-dom`, and `react-router-dom`. No heavy third-party editor packages (like Monaco or CodeMirror); uses a custom-built, lightweight syntax-highlighted editor.
- **True DOM & CSSOM Verification**: Offscreen sandboxed `<iframe>` execution allows deep layout geometry (`getBoundingClientRect`), computed styles (`getComputedStyle`), stylesheet rule traversal (`CSSStyleRule`), and `@media` query inspection.
- **Turnkey Offline Persistence**: LocalStorage-backed auth, session handling, user progress, activity heatmaps, and debounced challenge code drafts. Includes pre-seeded demo accounts and one-click guest access.

---

## 2. High-Level Architecture

```mermaid
flowchart TD
    subgraph UI ["Client Layer (React 18 + Tailwind CSS)"]
        Landing["Landing Page (/)"]
        Auth["Auth Page (/auth)"]
        Dashboard["Student Dashboard (/dashboard)"]
        Roadmap["Curriculum Roadmap (/roadmap)"]
        Workspace["Interactive Workspace (/workspace/:id)"]
        Pricing["Plan Switcher (/pricing)"]
    end

    subgraph State ["Client State & Storage (React Context)"]
        StoreContext["StoreProvider (src/lib/store.tsx)"]
        LocalStorageDB[("LocalStorage: codecraft.db.v1")]
        LocalStorageDrafts[("LocalStorage: codecraft.drafts.v1")]
    end

    subgraph Engine ["Test Execution Engine (src/lib/runner.ts)"]
        Builder["buildDocument(html, css)"]
        OffscreenIframe["Sandboxed &lt;iframe&gt; (allow-scripts allow-same-origin)"]
        DOMFlusher["doc.documentElement.getBoundingClientRect()"]
        TestHarness["makeContext(doc, html, css)"]
        Assertions["Challenge Assertions (DOM / CSSOM Checks)"]
    end

    UI --> StoreContext
    StoreContext <--> LocalStorageDB
    StoreContext <--> LocalStorageDrafts

    Workspace --> Builder
    Builder --> OffscreenIframe
    OffscreenIframe --> DOMFlusher
    DOMFlusher --> TestHarness
    TestHarness --> Assertions
    Assertions -->|Test Results & Timings| Workspace
```

---

## 3. Tech Stack & Dependencies

| Layer | Technology | Version | Purpose / Notes |
| :--- | :--- | :--- | :--- |
| **Framework** | React | `^18.3.1` | View layer, component composition |
| **Routing** | React Router DOM | `^6.26.2` | Client-side routing, protected routes, URL state |
| **Language** | TypeScript | `^5.6.3` | Strict type safety across curriculum, runner, and UI |
| **Build Tool** | Vite | `^5.4.10` | Fast HMR and ES module bundler |
| **Styling** | Tailwind CSS | `^3.4.14` | Utility classes configured with custom design tokens |
| **PostCSS / Autoprefixer**| PostCSS | `^8.4.47` | CSS transformation and vendor prefixing |
| **Typography** | Google Fonts | Web CDN | *Plus Jakarta Sans* (Display/Headers), *Inter* (Body), *JetBrains Mono* (Code) |
| **Icons** | Material Symbols Outlined | Web CDN | Variable font symbol set |
| **Backend Runtime** | *None* | N/A | Fully decoupled, static client-only app |

### Why Minimal Dependencies?
- **Fast First Paint & Small Bundle**: Eliminates 5-10MB Monaco/CodeMirror bundles; loads in milliseconds.
- **Sandboxed Security**: Sandboxing uses the browser's native `iframe` boundary without remote code execution vectors.
- **Portability**: Entire platform compiles to standard static assets (`dist/`) suitable for offline, air-gapped, or edge CDN hosting.

---

## 4. Repository & Directory Structure

```
learning-platform/
├── index.html                   # HTML entry point, Google Fonts, Material Symbols, viewport meta
├── package.json                 # Project scripts and dependencies
├── postcss.config.js            # PostCSS configuration (Tailwind & Autoprefixer)
├── tailwind.config.js           # "Metallic Chic DevStudio" color palette, spacing, and shadows
├── tsconfig.json                # TypeScript project configuration
├── vite.config.ts               # Vite bundler configuration
│
├── src/
│   ├── main.tsx                 # React DOM mount point
│   ├── App.tsx                  # BrowserRouter, route guards, route definitions, ScrollToTop
│   ├── index.css                # Tailwind directives, base font styles, scrollbar aesthetics
│   ├── vite-env.d.ts            # Vite client types
│   │
│   ├── components/
│   │   ├── Chrome.tsx           # Global Header, Footer, and PageShell layout wrappers
│   │   ├── CodeEditor.tsx       # Dual-pane HTML/CSS editor with custom syntax highlighting
│   │   ├── LivePreview.tsx      # Real-time multi-viewport iframe preview & test result console
│   │   └── ui.tsx               # Atomic UI components: Button, Pill, ProgressBar, Modal, Tabs
│   │
│   ├── content/
│   │   ├── index.ts             # Curriculum registry, challenge lookups, helper utilities
│   │   ├── modules-01-03.ts     # Modules 1–3 definitions (HTML Structure, Text, Links/Media)
│   │   └── modules-04-05.ts     # Modules 4–5 definitions (CSS Selectors, Box Model & Flex/Grid)
│   │
│   ├── lib/
│   │   ├── highlight.ts         # Lightweight regex syntax tokenizer (HTML tags, attributes, CSS)
│   │   ├── runner.ts            # Offscreen test runner orchestrator and document assembler
│   │   ├── stats.ts             # Streak algorithms, progress aggregations, unlock validators
│   │   ├── store.tsx            # React Context provider, LocalStorage sync, auth & draft management
│   │   ├── test-utils.ts        # DOM/CSSOM assertions: style checks, computed px, rule collectors
│   │   └── types.ts             # Core domain models, schemas, and contract interfaces
│   │
│   └── pages/
│       ├── AuthPage.tsx         # Sign in, Sign up, and Guest authentication views
│       ├── Landing.tsx          # Marketing landing page, curriculum overview, feature highlights
│       ├── Pricing.tsx          # Tier selection (Starter Free vs Professional $19/mo)
│       ├── Progress.tsx         # Student Dashboard (analytics, heatmaps) & Sequential Roadmap
│       └── Workspace.tsx        # Split-screen interactive IDE, drawer, runners, and solutions
│
└── stitch_interactive_code_learning_platform/
    └── metallic_chic_devstudio/
        └── DESIGN.md            # Design specifications, typography rules, and color palettes
```

---

## 5. Domain Model & Data Schemas

All core domain entities are defined in `src/lib/types.ts`:

### 1. Curriculum & Challenges
```typescript
export type Challenge = {
  id: string;                      // e.g. "m1c1", "m5c3"
  title: string;                   // Display title
  objective: string;               // Core educational prompt
  bullets: string[];               // Actionable acceptance criteria
  syntax: SyntaxCard[];            // Syntax cheat-sheet cards
  starter: EditorFiles;            // Initial HTML and CSS code
  solution: EditorFiles;           // Verified reference solution
  assertions: Assertion[];         // Automated test validation functions
};

export type LessonModule = {
  id: string;                      // e.g. "html-structure", "box-model"
  label: string;                   // "Module 01"
  order: number;                   // 1 to 5
  focus: string;                   // e.g. "HTML CORE", "CSS LAYOUT"
  title: string;                   // Module headline
  summary: string;                 // High-level description
  level: "Beginner" | "Core" | "Intermediate";
  minutes: number;                 // Estimated completion time
  xp: number;                      // Experience points awarded
  tags: string[];                  // Keywords
  challenges: Challenge[];         // Ordered array of challenges
};
```

### 2. Automated Test Assertion Engine
```typescript
export type TestContext = {
  doc: Document;                                          // Rendered document in sandboxed iframe
  html: string;                                           // Raw user HTML string
  css: string;                                            // Raw user CSS string
  style: (selector: string, prop: string) => string;     // Computed CSS property value
  px: (selector: string, prop: string) => number;         // Parsed numeric px value
  hasRule: (selector: string, prop?: string) => boolean;  // CSSStyleRule presence in stylesheet
  count: (selector: string) => number;                    // QuerySelectorAll count
  query: (selector: string) => Element | null;            // QuerySelector match
};

export type Assertion = {
  id: string;
  label: string;
  check: (ctx: TestContext) => boolean;
};
```

### 3. User & Persistence
```typescript
export type UserProgress = {
  solved: Record<string, number>;        // challengeId -> assertions passed count
  completed: Record<string, string>;     // challengeId -> ISO timestamp of 100% pass
  runs: number;                          // Total test executions triggered
  seconds: number;                       // Cumulative time spent in workspace
  activity: Record<string, number>;      // "YYYY-MM-DD" -> count of test runs
  streakBest: number;                    // Highest consecutive daily streak
};

export type User = {
  id: string;
  name: string;
  email: string;
  plan: "free" | "pro";
  createdAt: string;
  isGuest: boolean;
  progress: UserProgress;
};
```

---

## 6. Assertion & In-Browser Test Runner Engine

### How Tests Execute (`src/lib/runner.ts`)
1. **Document Synthesis (`buildDocument`)**:
   - Injects the user's CSS inside `<style id="codecraft-user-css">`.
   - If user code already has full `<!DOCTYPE html>`, `<html>`, or `<head>`, it safely injects the stylesheet into `<head>` without mangling the document structure.
   - If partial code is provided, wraps it in standard HTML5 boilerplate with a responsive viewport.
2. **Synchronous Offscreen Iframe Mounting**:
   - An offscreen `<iframe>` is appended to the host document with `sandbox="allow-scripts allow-same-origin"`.
   - The document is written synchronously via `doc.open()`, `doc.write()`, and `doc.close()` to prevent background tab throttling.
3. **Forced Layout Calculation**:
   - Calls `doc.documentElement.getBoundingClientRect()` and accesses `doc.body.offsetHeight` to trigger layout recalculation, ensuring computed styles and pixel values are up-to-date.
4. **Context Evaluation (`src/lib/test-utils.ts`)**:
   - Assertions run against the rendered DOM and stylesheet rules via `collectRules(doc)`.
   - Traverses nested rules including `@media` at-rules.
   - Computes styles (`window.getComputedStyle`) and pixel values (`toPx`).
5. **Frame Teardown**:
   - In a `finally` block, the offscreen iframe is immediately removed from the DOM, preventing memory leaks.

---

## 7. Curriculum Structure

The platform contains **5 core modules** with **19 hands-on challenges**:

| # | Module ID | Module Title | Level | XP | Challenges | Focus Concepts |
|---|:---|:---|:---:|:---:|:---:|:---|
| **01** | `html-structure` | HTML Structure & Boilerplate | Beginner | 150 | 3 | `<!DOCTYPE html>`, `lang="en"`, `<head>`, `<title>`, `<h1>`, `<header>`, `<main>`, `<footer>`, semantic landmark hierarchy |
| **02** | `text-semantics` | Text Tags, Typography & Lists | Beginner | 200 | 4 | Heading progression (`h1`-`h4`), `<strong>`, `<em>`, `<blockquote>`, `<cite>`, `<code>`, nested `<ol>`/`<ul>`, `<dl>`/`<dt>`/`<dd>`, `<abbr>` |
| **03** | `links-media` | Links, Navigation & Images | Core | 225 | 3 | `<nav>`, internal anchor routing (`href="#section"`), target `_blank` with `rel="noopener"`, `mailto:`, `tel:`, `<img>` with `alt`, `<figure>`, `<figcaption>` |
| **04** | `css-selectors` | CSS Selectors & Cascade | Core | 300 | 5 | Element selectors, class selectors, grouping, descendant vs child combinators (`>` vs space), ID specificity, pseudo-classes (`:hover`, `:focus-visible`), `@media` queries |
| **05** | `box-model` | The CSS Box Model & Layout Flow | Intermediate | 375 | 4 | `box-sizing: border-box`, padding, margin collapsing, auto margins (`margin: 0 auto`), `display: flex`, alignment (`justify-content`, `gap`), `display: grid` with `grid-template-columns: repeat(...)` |

### Unlock Progression
- Module 01 is unlocked by default.
- Modules 02 through 05 unlock sequentially only when all challenges in the preceding module are 100% completed (`isModuleUnlocked`).

---

## 8. Application Routes & Navigation Matrix

| Route | Component | Access | Description |
| :--- | :--- | :---: | :--- |
| `/` | `Landing` | Public | Hero showcase, interactive code preview teaser, curriculum breakdown, testimonials, FAQ, footer |
| `/auth` | `AuthPage` | Public (Redirects if signed in) | Sign in, account registration, or one-click Guest session creation |
| `/dashboard` | `Dashboard` | **Protected** | Learning stats: challenges solved, completion %, run counts, total time, active streak, 28-day activity heatmap, badges |
| `/roadmap` | `Roadmap` | **Protected** | Visual module dependency track with locked/unlocked state badges, challenge progress, and quick-launch links |
| `/workspace` | `Workspace` | **Protected** | Automatically finds the learner's next incomplete challenge across unlocked modules and opens the IDE |
| `/workspace/:challengeId` | `Workspace` | **Protected** | Direct link to a specific challenge workspace; redirects to `/roadmap` if module is locked |
| `/pricing` | `Pricing` | Public | Interactive comparison between Starter ($0) and Professional ($19/mo); toggles plan state in user profile |
| `*` | `Navigate` | Public | Catches invalid routes and redirects to `/` |

---

## 9. Design System: "Metallic Chic DevStudio"

Defined in `tailwind.config.js` and `stitch_interactive_code_learning_platform/metallic_chic_devstudio/DESIGN.md`, the platform utilizes a precision engineering aesthetic inspired by Material You tonal palettes:

- **Surface Tones**: `#fcf8ff` (base), `#f1ecf9` (container), `#ebe6f3` (high container), `#1c1a23` (on-surface text).
- **Brand Accents**: Deep cobalt primary (`#233a87`), slate blue secondary (`#385bac`), indigo tertiary (`#2e3f66`).
- **Dark Mode Editor Theme**: Low-reflection dark studio palette:
  - Base: `#131722`
  - Gutter / Surface: `#1B2236`
  - Elevated / Active Tab: `#252D4A`
- **Elevations & Shadows**: Subtle metallic lighting effects (`shadow-metallic`, `shadow-metallic-hover`).
- **Typography**:
  - Headings / Display: *Plus Jakarta Sans* (tight tracking, heavy weights)
  - Body / Copy: *Inter*
  - Code / Tokens: *JetBrains Mono*

---

## 10. Development, Build & Verification Workflow

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher

### Scripts
```bash
# 1. Install dependencies
npm install

# 2. Start local development server (with HMR)
npm run dev

# 3. Perform TypeScript type checking
npm run typecheck

# 4. Create production build (tsc -b && vite build)
npm run build

# 5. Preview production build locally
npm run preview
```

### Pre-configured Credentials
- **Demo Account**:
  - Email: `sarah@codecraft.dev`
  - Password: `codecraft`
  - *Status*: Preloaded with completed Modules 1–3, partial Module 4, 7-day streak, and 52 test runs.
- **Guest Access**:
  - Instant one-click login from `/auth` without entering credentials (fresh zero-progress profile).

---

## 11. LLM Decision & Evaluation Matrix

Use this matrix when deciding how to integrate, refactor, or extend CodeCraft:

| Criterion | Evaluation | Rationale / Guidance for LLMs |
| :--- | :--- | :--- |
| **Extensibility (Curriculum)** | **High** | Adding new lessons requires simply appending to `src/content/modules-*.ts`. No database migrations or schema syncs required. |
| **Extensibility (Assertion Suite)**| **High** | The `TestContext` abstraction allows testing text content, DOM structures, computed styles, pixel bounding boxes, and CSS rules without external test frameworks. |
| **Security & Sandboxing** | **Medium-High** | Code runs in an `<iframe>` with `sandbox="allow-scripts allow-same-origin"`. Because the app is client-only with no server secrets or cookies, attack surface is minimal. If sensitive auth tokens or cross-user data are added later, iframe isolation should be moved to a distinct origin (e.g. `sandbox.domain.com`). |
| **Production Readiness (Frontend)** | **High** | Clean component architecture, TypeScript interfaces, responsive viewports, debounced autosave, accessibility attributes, and error boundaries. |
| **Production Readiness (Backend)** | **None (By Design)** | All auth and data persist to browser `localStorage`. To make this multi-tenant with cloud sync, replace `src/lib/store.tsx` with Supabase, Neon PostgreSQL, or an API client. The store interface is already cleanly decoupled. |
| **Language Support** | **HTML & CSS** | The runner is optimized for HTML and CSS. Adding JavaScript challenges would require extending the runner to capture console output and eval script snippets inside the iframe context. |
| **Code Editor Capability** | **Lightweight** | Uses a custom textarea-overlay syntax highlighter (`highlight.ts`). For advanced IDE features (multi-cursor, code folding, intellisense, autocomplete), replace `CodeEditor.tsx` with Monaco or CodeMirror. |

---

## 12. License & Author

- **Project**: CodeCraft
- **Version**: 1.0.0
- **Type**: Open Source Educational Platform

