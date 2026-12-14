# CodeCraft Curriculum Mapping — 19 → 40 → 60 Lessons

Audit date: 2026-12-10
Scope: Phase 6, Step 6.1 (curriculum architecture / lesson mapping)
Status: **Implemented.** All 60 lessons (40 original + 20 JavaScript) are live; the 12 × 5 module regrouping is applied. See [§8](#8-phase-6-completion-record) for the implementation record and [`docs/steps/phase-6-completion.md`](steps/phase-6-completion.md) for verification.

---

## 1. Audit of the Existing Curriculum

The current curriculum lives in `apps/web/src/content/modules-01-03.ts` and `modules-04-05.ts`, exported through `apps/web/src/content/index.ts` as five modules and nineteen challenges.

| Existing module | ID | Level | Challenges | Assertions |
|---|---|---|---:|---:|
| Module 01 — HTML Structure & Boilerplate | `html-structure` | Beginner | 3 | 12 |
| Module 02 — Text Tags, Typography & Lists | `text-semantics` | Beginner | 4 | 15 |
| Module 03 — Links, Navigation & Images | `links-media` | Core | 3 | 10 |
| Module 04 — CSS Selectors & Cascade | `css-selectors` | Intermediate | 5 | 18 |
| Module 05 — The CSS Box Model & Layout Flow | `box-model` | Intermediate | 4 | 16 |
| **Total** | | | **19** | **71** |

### Existing challenge inventory (all 19 accounted for)

| # | ID | Title | Current module | Assertions |
|---:|---|---|---|---:|
| 1 | `m1c1` | Document Skeleton | 01 — HTML Structure | 4 |
| 2 | `m1c2` | Semantic Landmarks | 01 — HTML Structure | 4 |
| 3 | `m1c3` | Sections & Heading Order | 01 — HTML Structure | 4 |
| 4 | `m2c1` | Typography Hierarchy | 02 — Text & Typography | 4 |
| 5 | `m2c2` | Inline Semantics & Quotes | 02 — Text & Typography | 5 |
| 6 | `m2c3` | Lists & Ordering | 02 — Text & Typography | 3 |
| 7 | `m2c4` | Description Lists & Abbreviations | 02 — Text & Typography | 3 |
| 8 | `m3c1` | Navigation & Anchor Rules | 03 — Links & Media | 3 |
| 9 | `m3c2` | Deep Links & Section IDs | 03 — Links & Media | 3 |
| 10 | `m3c3` | Responsive Images & Figures | 03 — Links & Media | 4 |
| 11 | `m4c1` | Element Selectors | 04 — CSS Selectors | 4 |
| 12 | `m4c2` | Class Selectors & Highlight Cards | 04 — CSS Selectors | 4 |
| 13 | `m4c3` | Compound Selectors | 04 — CSS Selectors | 4 |
| 14 | `m4c4` | Specificity & IDs | 04 — CSS Selectors | 3 |
| 15 | `m4c5` | Pseudo-classes & Media Queries | 04 — CSS Selectors | 3 |
| 16 | `m5c1` | The Box Model | 05 — Box Model & Flow | 4 |
| 17 | `m5c2` | Auto Margins & Centering | 05 — Box Model & Flow | 4 |
| 18 | `m5c3` | Flexbox Toolbar | 05 — Box Model & Flow | 4 |
| 19 | `m5c4` | Responsive Grid | 05 — Box Model & Flow | 4 |

**Audit observations**

- Every challenge already has starter code, a reference solution, syntax cards, and passing assertions; the grading contract is stable and must not change.
- The first ten challenges form a coherent HTML track (structure → text → links/media). The last nine form a CSS track (selectors → box model → flex/grid).
- There are no tables, forms, audio/video, semantic metadata, ARIA, or modern CSS lessons yet.
- CSS coverage stops at flexbox/grid; positioning, pseudo-elements, custom properties, transitions, transforms, and a dedicated responsive-design lesson are missing.
- Challenge IDs are referenced by progress records, drafts, and tests. All 19 IDs must be preserved exactly.

---

## 2. Proposed 40-Lesson Architecture

Two tracks, eight modules of five lessons each. This grouping matches the Phase 6 implementation batches (HTML lessons 1–5, 6–10, 11–15, 16–20; CSS lessons 1–5, 6–10, 11–15, 16–20).

| Module | Track | Lessons | Existing | New |
|---|---|---:|---:|---:|
| 01 — HTML Foundations | HTML | 1–5 | 5 | 0 |
| 02 — HTML Content, Links & Media | HTML | 6–10 | 5 | 0 |
| 03 — HTML Forms & Interactive Elements | HTML | 11–15 | 0 | 5 |
| 04 — HTML Metadata, Accessibility & Capstone | HTML | 16–20 | 0 | 5 |
| 05 — CSS Selectors & Fundamentals | CSS | 21–25 | 5 | 0 |
| 06 — CSS Box Model & Flow | CSS | 26–30 | 2 | 3 |
| 07 — CSS Layout Systems | CSS | 31–35 | 2 | 3 |
| 08 — CSS Motion, Responsive & Modern | CSS | 36–40 | 0 | 5 |
| **Total** | | **40** | **19** | **21** |

The module column in the mapping below is the **Phase 6 target grouping**. It regroups the existing 19 challenges into five-lesson modules; it does not change any challenge ID, starter, solution, assertion, or copy. The current five modules remain untouched until implementation steps 6.2–6.9.

---

## 3. Full Lesson Mapping (40 Lessons)

Legend: **Existing** = already implemented in the current curriculum; **New** = missing lesson to be built in Phase 6.

| Lesson | Title | Module | Status | Existing ID | Learning objective |
|---:|---|---|---|---|---|
| 01 | Document Skeleton | 01 · HTML Foundations | Existing | `m1c1` | Declare the HTML5 doctype, set the document language, add a title, and provide one top-level heading. |
| 02 | Typography Hierarchy | 01 · HTML Foundations | Existing | `m2c1` | Build a heading outline that steps down one level at a time and support each subheading with body copy. |
| 03 | Semantic Landmarks | 01 · HTML Foundations | Existing | `m1c2` | Replace generic containers with `header`, `nav`, `main`, and `footer` landmarks. |
| 04 | Sections & Heading Order | 01 · HTML Foundations | Existing | `m1c3` | Split long pages into sections, open every section with an `h2`, and avoid skipped heading levels. |
| 05 | Inline Semantics & Quotes | 01 · HTML Foundations | Existing | `m2c2` | Mark importance with `strong`, emphasis with `em`, quote sources with `blockquote`/`cite`, and tag inline `code`. |
| 06 | Lists & Ordering | 02 · HTML Content, Links & Media | Existing | `m2c3` | Build unordered checklists, ordered steps, and lists nested inside list items. |
| 07 | Description Lists & Abbreviations | 02 · HTML Content, Links & Media | Existing | `m2c4` | Pair terms and definitions with `dl`/`dt`/`dd` and expand acronyms with `abbr[title]`. |
| 08 | Navigation & Anchor Rules | 02 · HTML Content, Links & Media | Existing | `m3c1` | Create navigation with resolvable `href` values and protect `target="_blank"` links with `rel="noopener"`. |
| 09 | Deep Links & Section IDs | 02 · HTML Content, Links & Media | Existing | `m3c2` | Make long pages navigable with section IDs and in-page anchors that resolve to headings. |
| 10 | Responsive Images & Figures | 02 · HTML Content, Links & Media | Existing | `m3c3` | Describe images with alt text, wrap media in `figure`/`figcaption`, and defer offscreen loading. |
| 11 | Audio, Video & Iframe Embeds | 03 · HTML Forms & Interactive Elements | New | — | Embed audio and video with controls, captions, and fallback content, and use `iframe` responsibly with a `title`. |
| 12 | Tables | 03 · HTML Forms & Interactive Elements | New | — | Structure tabular data with `caption`, `thead`, `tbody`, header cells, and `scope`, and avoid tables for layout. |
| 13 | Forms: Structure & Labels | 03 · HTML Forms & Interactive Elements | New | — | Build a form with `form`, `fieldset`/`legend`, and `label` elements explicitly associated with their controls. |
| 14 | Input Types & Validation | 03 · HTML Forms & Interactive Elements | New | — | Choose appropriate `input` types and apply native validation with `required`, `pattern`, `min`, `max`, and `type`. |
| 15 | Select, Textarea & Fieldset | 03 · HTML Forms & Interactive Elements | New | — | Collect multi-line text, preset choices, and grouped controls with accessible labels and sensible defaults. |
| 16 | Details, Summary & Dialog | 04 · HTML Metadata, Accessibility & Capstone | New | — | Add native disclosure and modal interfaces with `details`/`summary` and `dialog` without custom JavaScript widgets. |
| 17 | Meta Tags, SEO & Open Graph | 04 · HTML Metadata, Accessibility & Capstone | New | — | Describe pages for search and sharing with `title`, description, canonical, Open Graph, and Twitter metadata. |
| 18 | ARIA & Accessible Patterns | 04 · HTML Metadata, Accessibility & Capstone | New | — | Apply ARIA roles, states, and labels only where native HTML is insufficient, and keep keyboard and screen-reader behaviour intact. |
| 19 | Art Direction & Responsive Sources | 04 · HTML Metadata, Accessibility & Capstone | New | — | Serve resolution-aware and art-directed images with `srcset`, `sizes`, and `picture`, with proper format fallbacks. |
| 20 | HTML Capstone: Landing Page | 04 · HTML Metadata, Accessibility & Capstone | New | — | Assemble a complete semantic, accessible landing page using the HTML lessons end to end. |
| 21 | Element Selectors | 05 · CSS Selectors & Fundamentals | Existing | `m4c1` | Style bare elements and reset default margins with element selectors. |
| 22 | Class Selectors & Highlight Cards | 05 · CSS Selectors & Fundamentals | Existing | `m4c2` | Target reusable classes to style a highlighted card, including background, border, spacing, and typography. |
| 23 | Compound Selectors | 05 · CSS Selectors & Fundamentals | Existing | `m4c3` | Combine classes and negations so an active card is styled without leaking rules into its siblings. |
| 24 | Specificity & IDs | 05 · CSS Selectors & Fundamentals | Existing | `m4c4` | Resolve conflicting declarations by outranking a class rule with an ID selector, without `!important`. |
| 25 | Pseudo-classes & Media Queries | 05 · CSS Selectors & Fundamentals | Existing | `m4c5` | Add hover, focus-visible, and first-breakpoint states that respond to user interaction and viewport changes. |
| 26 | The Box Model | 06 · CSS Box Model & Flow | Existing | `m5c1` | Calculate content, padding, border, and margin, and switch to `border-box` sizing so declared widths match rendered widths. |
| 27 | Auto Margins & Centering | 06 · CSS Box Model & Flow | Existing | `m5c2` | Center a bounded container with `margin: auto` and verify equal free space on both sides. |
| 28 | Display & Normal Flow | 06 · CSS Box Model & Flow | New | — | Compare `block`, `inline`, `inline-block`, and `none`, and predict how normal flow stacks and wraps elements. |
| 29 | Colors, Units & Typography | 06 · CSS Box Model & Flow | New | — | Choose color models, relative and absolute units, and a readable type scale with line height and letter spacing. |
| 30 | Backgrounds, Borders & Shadows | 06 · CSS Box Model & Flow | New | — | Shape surfaces with background layers and gradients, border shorthands and radii, and layered box shadows. |
| 31 | Flexbox Toolbar | 07 · CSS Layout Systems | Existing | `m5c3` | Build a toolbar with `display: flex`, `justify-content`, `align-items`, `gap`, and padding. |
| 32 | Responsive Grid | 07 · CSS Layout Systems | Existing | `m5c4` | Create a three-column grid with `repeat`/`fr` tracks and collapse it to one column at a breakpoint. |
| 33 | Grid Areas & Layout Patterns | 07 · CSS Layout Systems | New | — | Place items with `grid-template-areas` and `grid-area` to build named page layouts and responsive card grids. |
| 34 | Positioning & z-index | 07 · CSS Layout Systems | New | — | Choose `static`, `relative`, `absolute`, `fixed`, and `sticky` positioning and control stacking contexts with `z-index`. |
| 35 | Pseudo-elements & Structural Selectors | 07 · CSS Layout Systems | New | — | Generate decorative content with `::before`/`::after` and target element positions with `:nth-child` and `:not()`. |
| 36 | Custom Properties & Design Tokens | 08 · CSS Motion, Responsive & Modern | New | — | Define reusable custom properties, override them by scope, and build a small design-token system. |
| 37 | Transitions & Transforms | 08 · CSS Motion, Responsive & Modern | New | — | Animate state changes with transitions and move, scale, or rotate elements with transforms. |
| 38 | Keyframe Animations & Motion | 08 · CSS Motion, Responsive & Modern | New | — | Choreograph multi-step `@keyframes` animations and respect `prefers-reduced-motion`. |
| 39 | Responsive Design & Media Queries | 08 · CSS Motion, Responsive & Modern | New | — | Design mobile-first layouts with `min-width` breakpoints, fluid sizing, and viewport-aware media. |
| 40 | Modern CSS & Capstone | 08 · CSS Motion, Responsive & Modern | New | — | Combine modern selectors, logical properties, `clamp()`, and container queries in a responsive capstone page. |

**Count check: 40 lessons = 19 Existing + 21 New.**

---

## 4. The 21 Missing Lessons

| Module | New lessons | Count |
|---|---|---:|
| 03 · HTML Forms & Interactive Elements | 11 Audio/Video/Iframe · 12 Tables · 13 Forms Structure & Labels · 14 Input Types & Validation · 15 Select, Textarea & Fieldset | 5 |
| 04 · HTML Metadata, Accessibility & Capstone | 16 Details/Summary/Dialog · 17 Meta/SEO/Open Graph · 18 ARIA · 19 Art Direction & Responsive Sources · 20 HTML Capstone | 5 |
| 06 · CSS Box Model & Flow | 28 Display & Normal Flow · 29 Colors, Units & Typography · 30 Backgrounds, Borders & Shadows | 3 |
| 07 · CSS Layout Systems | 33 Grid Areas & Layout Patterns · 34 Positioning & z-index · 35 Pseudo-elements & Structural Selectors | 3 |
| 08 · CSS Motion, Responsive & Modern | 36 Custom Properties · 37 Transitions & Transforms · 38 Keyframe Animations · 39 Responsive Design · 40 Modern CSS & Capstone | 5 |
| **Total** | | **21** |

Modules 01, 02, and 05 contain only existing challenges; they are already complete at five lessons each.

---

## 5. Progression Rationale

**HTML track (lessons 1–20):** document skeleton → heading/paragraph outline → landmarks → sections → inline text semantics → lists → description lists → links → in-page deep links → images/figures → audio/video/embeds → tables → form structure/labels → input types/validation → richer controls → native disclosure/dialog → metadata/SEO → ARIA → responsive media → capstone. The learner moves from reading a document to structuring content, connecting pages, embedding media, collecting input, and finally publishing an accessible page.

**CSS track (lessons 21–40):** element selectors → classes → compound selectors → specificity → pseudo-class/interaction states → box model → centering → display/normal flow → color, units, and type → surfaces (background/border/shadow) → flexbox → grid → grid areas → positioning → pseudo-elements → custom properties → transitions/transforms → keyframe motion → responsive strategy → modern CSS capstone. Each lesson reuses the preceding layout model before introducing the next one.

**Duplicate avoidance (deliberate scope boundaries):**

- **10 Responsive Images & Figures vs 19 Art Direction & Responsive Sources:** lesson 10 covers `alt`, `figure`/`figcaption`, and `loading="lazy"`; lesson 19 covers `srcset`, `sizes`, `<picture>`, art direction, and format fallbacks.
- **25 Pseudo-classes & Media Queries vs 35 Pseudo-elements & Structural Selectors:** lesson 25 covers state pseudo-classes (`:hover`, `:focus-visible`, media-query preview); lesson 35 covers generated content (`::before`/`::after`) and structural selectors (`:nth-child`, `:not()`).
- **32 Responsive Grid vs 33 Grid Areas:** lesson 32 covers implicit/explicit tracks and `repeat()`/`fr`; lesson 33 covers named template areas and full page-layout patterns.
- **32 Responsive Grid vs 39 Responsive Design:** lesson 32 includes one grid-collapse breakpoint; lesson 39 covers mobile-first strategy, breakpoint selection, fluid type, and viewport-aware media.
- **17 Meta/SEO vs 01 Document Skeleton:** lesson 01 only adds `charset`, viewport, and a title; lesson 17 covers description, canonical, Open Graph, Twitter cards, and social previews.
- **20 HTML Capstone vs 40 CSS Capstone:** lesson 20 is semantic, accessible markup only; lesson 40 styles and animates that page with modern CSS.

No existing challenge is renamed, rewritten, renumbered in ID, or scheduled for deletion.

---

## 6. Implementation Guardrails (for Steps 6.2–6.9)

1. **Preserve all 19 existing challenge IDs** and their starter/solution/assertion behaviour. They are referenced by progress, drafts, and tests.
2. **Preserve the 71 existing assertions.** Do not weaken or replace them while adding lessons.
3. New lessons must follow the same content contract: `id`, `title`, `objective`, `bullets`, `syntax` cards, `starter`, `solution`, and assertions that pass the solution and fail the starter.
4. Keep the 40-lesson order above; module regrouping happens once in the curriculum architecture step, not ad hoc per lesson.
5. Add no lesson that duplicates an existing topic; use the scope boundaries in Section 5.
6. The current five modules and their order remain untouched until Phase 6 implementation begins.

---

## 7. Verification of This Audit

- All **19** existing challenge IDs from `modules-01-03.ts` and `modules-04-05.ts` appear exactly once as `Existing` rows.
- The mapping contains exactly **40** lesson slots and exactly **21** `New` rows.
- Every existing challenge retains its ID, title, and assertion count; no challenge content was edited.
- Lesson order is monotonic from HTML fundamentals (lesson 01) to advanced/modern CSS (lesson 40).
- No duplicate titles or overlapping objectives; scope boundaries are listed in Section 5.
- This step added only documentation files; it did not modify application code, curriculum content, routes, styling, or visual snapshots. (The working tree already contained the uncommitted Step 4.1 sandbox changes; this audit did not touch them.)

---

## 8. Phase 6 Completion Record

Implemented 2026-12-10. Sections 1–7 remain the planning and audit record; this section records the delivered curriculum.

| Module | Lessons | Challenge IDs (in order) | Assertions |
|---|---:|---|---:|
| 01 — HTML Foundations | 1–5 | `m1c1`, `m2c1`, `m1c2`, `m1c3`, `m2c2` | 21 |
| 02 — HTML Content, Links & Media | 6–10 | `m2c3`, `m2c4`, `m3c1`, `m3c2`, `m3c3` | 16 |
| 03 — HTML Forms & Interactive Elements | 11–15 | `html-forms-1` … `html-forms-5` | 25 |
| 04 — HTML Metadata, Accessibility & Capstone | 16–20 | `html-meta-1` … `html-meta-5` | 26 |
| 05 — CSS Selectors & Fundamentals | 21–25 | `m4c1` … `m4c5` | 18 |
| 06 — CSS Box Model & Flow | 26–30 | `m5c1`, `m5c2`, `css-flow-1` … `css-flow-3` | 23 |
| 07 — CSS Layout Systems | 31–35 | `m5c3`, `m5c4`, `css-layout-1` … `css-layout-3` | 23 |
| 08 — CSS Motion, Responsive & Modern | 36–40 | `css-modern-1` … `css-modern-5` | 26 |
| **Total** | **40** | | **178** |

- All **19** original challenge IDs and their **71** assertions are unchanged; the original challenge objects were only regrouped into the new module boundaries.
- All **21** new lessons are implemented with the mapped title, objective, and scope: **107** new assertions.
- The final flat order matches Section 3 exactly, including the interleaved CSS lessons 26–35.
- The eight modules carry `order: 1`–`8`, so the existing sequential gate (`order - 1`) walks the full track with no duplicate or skipped order values.
- Lesson count copy on the landing, dashboard, workspace, and progress pages is data-driven from `CURRICULUM.length`.

Full implementation and verification results: [`docs/steps/phase-6-completion.md`](steps/phase-6-completion.md).

---

## 9. JavaScript Track (40 → 60 Lessons)

The JavaScript track adds four modules of five lessons each, for a final total of **60 lessons / 12 modules / 269 assertions** (see the completion record in [`steps/javascript-track-completion.md`](steps/javascript-track-completion.md)).

| Module | ID | Lessons | Challenge IDs (in order) |
|---|---|---|---|
| 09 — JavaScript Fundamentals | `js-fundamentals` | 41–45 | `js-intro-1`, `js-vars-1`, `js-ops-1`, `js-logic-1`, `js-loops-1` |
| 10 — Functions and Data Structures | `js-functions` | 46–50 | `js-fn-1`, `js-scope-1`, `js-arrays-1`, `js-objects-1`, `js-syntax-1` |
| 11 — DOM and Browser Interaction | `js-dom` | 51–55 | `js-dom-1`, `js-events-1`, `js-forms-1`, `js-render-1`, `js-app-1` |
| 12 — Modern JavaScript | `js-modern` | 56–60 | `js-errors-1`, `js-json-1`, `js-async-1`, `js-fetch-1`, `js-project-1` |

The original 40 HTML/CSS challenge IDs and their order are unchanged; the four JavaScript banks were appended as new modules.
