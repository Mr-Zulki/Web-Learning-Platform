# Phase 6 Completion: The 40-Lesson Curriculum

## 1. Outcome

The curriculum defined in [`docs/CURRICULUM_MAPPING.md`](../CURRICULUM_MAPPING.md) is fully implemented.

| Measure | Before Phase 6 | After |
|---|---:|---:|
| Lessons | 19 | **40** |
| Modules | 5 | **8** (five lessons each) |
| Assertions | 71 | **178** |
| New lessons | 0 | **21** |

All **19** original challenge IDs, starters, solutions, and assertions are unchanged. The 21 new lessons follow the mapping's titles, objectives, module assignments, and scope boundaries.

This step finished the remaining **17** lessons (15–20, 28–30, 33–40), implemented the **8 × 5 regrouping** the mapping deferred, and verified the whole curriculum end to end.

---

## 2. Delivered curriculum

### 2.1 Module map

| Module | `order` | Lessons | Challenge IDs | Assertions |
|---|---:|---:|---|---:|
| 01 — HTML Foundations | 1 | 1–5 | `m1c1`, `m2c1`, `m1c2`, `m1c3`, `m2c2` | 21 |
| 02 — HTML Content, Links & Media | 2 | 6–10 | `m2c3`, `m2c4`, `m3c1`, `m3c2`, `m3c3` | 16 |
| 03 — HTML Forms & Interactive Elements | 3 | 11–15 | `html-forms-1` … `html-forms-5` | 25 |
| 04 — HTML Metadata, Accessibility & Capstone | 4 | 16–20 | `html-meta-1` … `html-meta-5` | 26 |
| 05 — CSS Selectors & Fundamentals | 5 | 21–25 | `m4c1` … `m4c5` | 18 |
| 06 — CSS Box Model & Flow | 6 | 26–30 | `m5c1`, `m5c2`, `css-flow-1` … `css-flow-3` | 23 |
| 07 — CSS Layout Systems | 7 | 31–35 | `m5c3`, `m5c4`, `css-layout-1` … `css-layout-3` | 23 |
| 08 — CSS Motion, Responsive & Modern | 8 | 36–40 | `css-modern-1` … `css-modern-5` | 26 |
| **Total** | | **40** | | **178** |

The flat order is exactly the mapping's order. The CSS track is interleaved around the preserved `m5c1`–`m5c4` challenges: lessons 26–27 and 31–32 are original content, while 28–30 and 33–35 are new. The legacy CSS challenges therefore now display as lessons 26, 27, 31, and 32 instead of 16–19, with their IDs and content untouched.

### 2.2 New lessons in this step

| Lesson | Title | ID | Assertions | Teaching focus |
|---:|---|---|---:|---|
| 15 | Select, Textarea & Fieldset | `html-forms-5` | 5 | Grouped radios, labelled `select` with a default, labelled multi-line `textarea` with `rows`/`maxlength` |
| 16 | Details, Summary & Dialog | `html-meta-1` | 5 | Native disclosure state and a labelled `<dialog>` closed by `form method="dialog"` |
| 17 | Meta Tags, SEO & Open Graph | `html-meta-2` | 5 | Title/description length, canonical URL, OG title/description/image, Twitter card |
| 18 | ARIA & Accessible Patterns | `html-meta-3` | 5 | `progressbar` value range, tab/tabpanel relationships, one selected tab, hidden inactive panel |
| 19 | Art Direction & Responsive Sources | `html-meta-4` | 5 | `<picture>` + art-directed `<source media>`, `srcset` candidates, `sizes`, fallback `img` |
| 20 | HTML Capstone: Landing Page | `html-meta-5` | 6 | Landmarks, clean outline, skip link, resolving nav with `aria-current`, captioned media, validated signup form |
| 28 | Display & Normal Flow | `css-flow-1` | 5 | Block vs inline vs inline-block vs none, normal-flow stacking |
| 29 | Colors, Units & Typography | `css-flow-2` | 5 | `rem` type scale, unitless leading, em tracking, muted color |
| 30 | Backgrounds, Borders & Shadows | `css-flow-3` | 5 | Border shorthand, radius, gradients, layered shadows, contrast |
| 33 | Grid Areas & Layout Patterns | `css-layout-1` | 5 | `grid-template-areas`, named `grid-area`, spanning header/footer, breakpoint remap |
| 34 | Positioning & z-index | `css-layout-2` | 5 | Sticky, relative context, absolute pinning, fixed note, explicit stack ordering |
| 35 | Pseudo-elements & Structural Selectors | `css-layout-3` | 5 | `::before`/`::after`, `:nth-child(2)`, `:not(.is-featured)` |
| 36 | Custom Properties & Design Tokens | `css-modern-1` | 5 | `:root` tokens, `var()` consumption, scoped overrides |
| 37 | Transitions & Transforms | `css-modern-2` | 5 | Property-scoped transitions, hover motion, `translate`/`scale`, lift |
| 38 | Keyframe Animations & Motion | `css-modern-3` | 5 | Multi-step keyframes, infinite pulse, staggered entrance, reduced motion |
| 39 | Responsive Design & Media Queries | `css-modern-4` | 5 | Mobile-first `min-width` breakpoints, `clamp()` type and spacing, measure cap |
| 40 | Modern CSS & Capstone | `css-modern-5` | 6 | `:is()`/`:has()`, logical properties, `clamp()`, `@container` grid |

Assertions added in this step: **87**. Added earlier in Step 6.2 (lessons 11–14): **20**. New total: **107**.

### 2.3 Duplicate-scope boundaries

The boundaries in mapping §5 are respected:

- Lesson 10 keeps `alt`, `figure`/`figcaption`, and `loading="lazy"`; lesson 19 owns `srcset`, `sizes`, `<picture>`, art direction, and format/source fallbacks.
- Lesson 25 owns state pseudo-classes; lesson 35 owns generated content and structural selectors.
- Lesson 32 owns `repeat()`/`fr` and one collapse breakpoint; lesson 33 owns named areas and full page patterns; lesson 39 owns mobile-first strategy and fluid sizing.
- Lesson 20 is semantic, accessible markup only; lesson 40 styles and animates the same concerns with modern CSS.
- Lesson 17 extends lesson 01: lesson 01 only adds charset, viewport, and title.

---

## 3. Architecture

### 3.1 Challenge banks, one module assembly point

The content files now export challenge arrays; `apps/web/src/content/index.ts` owns the eight module definitions and their order.

| File | Role |
|---|---|
| `modules-01-03.ts` | `htmlStructureChallenges`, `textSemanticsChallenges`, `linksMediaChallenges` |
| `modules-04-05.ts` | `selectorsChallenges`, `boxModelChallenges` |
| `modules-forms.ts` | `formsChallenges` |
| `modules-metadata.ts` | `metadataChallenges` |
| `modules-css-flow.ts` | `cssFlowChallenges` |
| `modules-css-layout.ts` | `cssLayoutChallenges` |
| `modules-css-modern.ts` | `cssModernChallenges` |

`index.ts` indexes every challenge by ID and fails fast on a duplicate or unknown ID, so a future module edit cannot silently drop or duplicate a lesson. Each module lists its five IDs explicitly, which makes the mapping order auditable in one file. No new dependency or build step was introduced.

### 3.2 Gating

`isModuleUnlocked` resolves `order - 1`. The eight modules use `order: 1`–`8`, so the unlock chain is sequential and complete. There are no duplicate orders, no skipped values, and no change to the unlock function.

### 3.3 Content-driven counts

Lesson/module counts on the landing, dashboard, workspace, progress, and roadmap pages all derive from `CURRICULUM`. The only remaining hard-coded curriculum labels are the pre-existing roadmap checkpoint strings "Selector basics" and "Final boss"; they are generic labels, not counts, and were outside this step's scope.

### 3.4 Achievement badges

`Progress.tsx` previously mapped five badges to the five old module IDs. Those IDs no longer exist, so leaving the map unchanged would have rendered five permanently unearned badges. The map now covers the eight current modules with the same card markup, icon treatment, progress bar, and layout. This is a data correction, not a redesign.

---

## 4. Files changed

| Path | Change |
|---|---|
| `apps/web/src/content/modules-metadata.ts` | **New.** Lessons 16–20. |
| `apps/web/src/content/modules-css-flow.ts` | **New.** Lessons 28–30. |
| `apps/web/src/content/modules-css-layout.ts` | **New.** Lessons 33–35. |
| `apps/web/src/content/modules-css-modern.ts` | **New.** Lessons 36–40. |
| `apps/web/src/content/modules-forms.ts` | Challenge bank; added lesson 15. Existing four lessons unchanged. |
| `apps/web/src/content/modules-01-03.ts` | Module wrappers converted to challenge banks. Challenge objects untouched. |
| `apps/web/src/content/modules-04-05.ts` | Module wrappers converted to challenge banks. Challenge objects untouched. |
| `apps/web/src/content/index.ts` | Eight module definitions, ordered ID lists, duplicate/unknown ID guards. |
| `apps/web/src/pages/Progress.tsx` | Badge map points at the eight current module IDs. |
| `docs/CURRICULUM_MAPPING.md` | Status updated and Phase 6 completion record added. |
| `docs/steps/phase-6-completion.md` | **New.** This record. |
| `tests/visual-baseline/*.png` | 15 regenerated captures (see §6). |

No dependency, route, component structure, typography, colour, spacing, or navigation change was made. The working tree still contains the uncommitted Step 4.1 sandbox changes and the Step 6.2 dynamic-count edits; this step did not alter them.

---

## 5. Verification

### 5.1 Static checks

| Check | Result |
|---|---|
| `npm run typecheck` | **Pass** (api, web, shared) |
| `npm run build` | **Pass** (production bundle, 156 modules) |

### 5.2 Curriculum structure

Checked from the exported `CURRICULUM` in a Playwright data test:

| Check | Result |
|---|---|
| Modules | **8**, each with exactly **5** challenges |
| Lessons | **40** |
| Module orders | `[1,2,3,4,5,6,7,8]` |
| Unique challenge IDs / titles / objectives / solution bodies / starter bodies | **40 / 40 / 40 / 40 / 40** |
| Original 19 IDs present | **19 / 19** |
| Original 19 assertion counts | **Unchanged** (`m1c1` 4, `m2c2` 5, `m3c3` 4, `m4c5` 3, `m5c4` 4, …) |
| Original 71 assertions | **Present** |
| New assertions | **107** |
| Assertions per lesson | **≥ 3** everywhere |

Every lesson's tests are also distinct: the audit found no duplicate titles, objectives, starters, or solution HTML.

### 5.3 Real browser workspace — development server

A temporary Playwright spec drove the actual Workspace UI for **all 40 lessons**, filling the real HTML/CSS editors, clicking **Run Tests**, and reading the assertion rows. Progress was seeded as fully solved so every module was unlocked.

| Result | Count |
|---|---:|
| Reference solutions passing **all** assertions | **40 / 40** |
| Starters failing **at least one** assertion | **40 / 40** |
| Smallest starter failure margin | **2 assertions** (`css-flow-1`, `css-modern-1`) |

The run exercised the real editor, sandboxed preview, `runAssertions`, grading, and results console — not a unit harness.

### 5.4 Production build

The same 40-lesson check ran against `vite preview` on `http://127.0.0.1:4173` against the minified bundle:

| Result | Count |
|---|---:|
| Solutions passing every assertion | **40 / 40** |
| Starters failing at least one | **40 / 40** |

All four spec tests passed in production. This matters because assertions are serialized into the sandbox: none of the new checks references module scope, so bundler minification cannot rename anything they use.

### 5.5 Navigation and sequential unlocking

Driven through the real router:

| Scenario | Result |
|---|---|
| No progress, open `/workspace/html-forms-1` (module 03) | Redirected to `/roadmap` — locked |
| Modules 01–03 complete, open lesson 15 | Unlocked |
| From lesson 15, use the next-challenge control | Navigates to `/workspace/html-meta-1` (lesson 16) |
| Modules 01–03 complete, open `/workspace/m4c1` (module 05) | Redirected to `/roadmap` — module 04 gates it |

### 5.6 Full test suite

| Command | Result |
|---|---|
| `npm run typecheck` | **Pass** |
| `npm run build` | **Pass** |
| `npm run test:shared` | **12 pass, 0 fail** |
| `npm run test:api` | **118 pass, 0 fail** |
| `npm run test:e2e:sync` | **4 pass, 0 fail** |
| `npm run test:visual` | **21 captures, 0 failures** |

`test:visual` only writes screenshots; it performs no pixel comparison. Pixel verification was therefore done separately in §6.

---

## 6. Visual snapshots — design lock status

All 21 route/viewport captures were regenerated. Comparing the new images with the previous working-tree baselines by content hash:

| Capture group | Result |
|---|---|
| `auth-*` (3), `pricing-*` (3) | **Unchanged**, and byte-identical to the committed baselines |
| `landing-*` (3) | Changed — now lists 8 modules and 40 lessons |
| `roadmap-*` (3) | Changed — 8 module rows, updated counts |
| `dashboard-*` (3) | Changed — 8 modules / 40 lessons, 8 badges, new continue lesson |
| `workspace-*` (3) | Changed — demo continue lesson is now `html-meta-2` |
| `workspace-challenge-*` (3) | Changed — footer reads "Lesson 1 of 8" and has 8 progress dots |

**Limitation, stated plainly:** zero-diff on the curriculum-bearing captures is impossible while the new curriculum is rendered, because the landing page, roadmap, dashboard, and workspace display module/lesson data directly. No styling, layout, spacing, typography, colour, or navigation was modified; `auth` and `pricing` — the only routes without curriculum content — remain pixel-identical, which supports that conclusion. Baselines were regenerated so the references match the current application. If they are intended as frozen references, they must be reverted and the content discrepancy accepted.

The dashboard's demo fixture also changes by construction: `CURRICULUM.slice(0, 3)` is now 15 lessons instead of 10, so the demo account continues at lesson 17 (`html-meta-2`). That is fixture data, not production account data.

---

## 7. Handoff notes and limitations

1. **Existing accounts may be re-gated.** Progress is keyed by challenge ID, so solved work is preserved. But strict sequential unlocking now requires modules 1–6 before module 7, etc. An account that previously had CSS progress may need to finish newly inserted HTML lessons before the related CSS module unlocks again. This is the mapped order, not a regression.
2. **Hard-coded roadmap checkpoint copy remains.** "1. Selector basics" and "N. Final boss" predate Phase 6 and are still hard-coded in `Progress.tsx`. They are generic labels, but they are no longer accurate for every module. Fixing them would be a separate copy change.
3. **Demo fixture placement.** `CURRICULUM[3]` is now module 04, so the demo seeds one solved lesson and a 2-assertion partial in that module. The dashboard's "Continue" target and workspace captures follow from that.
4. **Temporary verification files removed.** The verification spec, debug spec, audit spec, and preview config were deleted. No test file or dependency was added; `test-results/` was removed.
5. **Process cleanup.** The preview server on `:4173` was stopped and `tsconfig.tsbuildinfo` was restored to its committed state.
6. **No commit or push.** The entire working tree, including earlier Step 4.1 and Step 6.2 changes, remains uncommitted.

---

## 8. Completion checklist

| Requirement | Status |
|---|---|
| Exactly 40 lessons | **40** |
| All 19 original challenges intact | **Verified (IDs, content, 71 assertions)** |
| All 21 new lessons implemented | **21 / 21** |
| Reference solutions pass all assertions | **40 / 40 in dev and production** |
| Starters fail at least one assertion | **40 / 40 in dev and production** |
| Correct lesson order / 8 module assignments | **Verified against mapping** |
| Sequential unlocking and navigation | **Verified** |
| No duplicate lesson content | **Verified** |
| Typecheck / production build | **Pass** |
| Full test suite | **Pass** (shared 12, api 118, e2e 4, visual 21) |
| Design system preserved | **Yes; auth/pricing pixel-identical** |
| Visual baselines | **Regenerated; content diffs only (see §6)** |
| Mapping updated | **Yes** |
| Limitations reported honestly | **Yes (see §6, §7)** |

PHASE 6 COMPLETE.
