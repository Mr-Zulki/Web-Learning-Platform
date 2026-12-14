# JavaScript Track Completion Record

Implemented 2026-12-10. Validation completed and hardened 2026-12-13.

## Scope

- Four new modules (`js-fundamentals`, `js-functions`, `js-dom`, `js-modern`), each with five lessons, for a final curriculum of **60 lessons / 12 modules / 269 assertions** (91 of them in the JavaScript track).
- The 40 original HTML/CSS lessons are unchanged: same IDs, order, starters, solutions and assertions.
- All JavaScript executes in the isolated sandbox iframe (never the main app context). The sandbox prelude captures console output, uncaught errors, unhandled rejections and `localStorage`/`sessionStorage`, and shims `fetch` for the fixture endpoints.
- No new runtime dependencies and no design changes.

## Curriculum invariants (verified by `npm run test:curriculum`)

- 60 lessons total; 12 modules; 5 lessons per module; orders 1–12 with no duplicates.
- All 60 challenge IDs are unique.
- Original 40 IDs and their order are preserved.
- Every reference solution passes all of its assertions.
- Every starter fails at least one assertion.

## Coverage

- Variables, operators, conditions, loops (Fundamentals).
- Functions, scope, closures, arrays, objects, destructuring/spread/modern syntax (Functions).
- DOM selection/modification, events, forms, dynamic element creation, interactive app (DOM).
- Error handling, JSON/local storage, promises/async-await, fetch API, final project (Modern).

## Validation hardening (2026-12-13)

The previous production check could not validate the track:

- `test:curriculum:prod` used POSIX backgrounding inside an npm script, which fails when npm runs it through `cmd.exe` on Windows.
- The production Playwright test only marked the first 40 lessons complete, so Modules 10–12 redirected to the roadmap.
- It ran the **starter** code and accepted a run that produced no passing assertions, so it could not prove the sandbox worked in a minified build.
- It contained unreachable duplicate code after an early `return`.

Fixes:

- Added `playwright.curriculum.prod.config.ts`, which serves `apps/web/dist` with `vite preview` through Playwright's cross-platform `webServer`.
- Rewrote the production test to sign in to the demo account, mark all 60 challenges complete, load each of the **20 JavaScript reference solutions** as the learner draft, run it through the real workspace UI, and require “All assertions passed” for every lesson.
- Removed the dead code and the fragile `PLAYWRIGHT_BASE_URL` shell env requirement; the test now skips automatically under the dev config and runs under the prod config.

## Verification (2026-12-13)

| Check | Command | Result |
|---|---|---|
| Typecheck (api, web, shared) | `npm run typecheck` | Pass |
| Shared unit tests | `npm run test:shared` | 12 passed |
| API unit tests | `npm run test:api` | 118 passed |
| Curriculum structure + all 60 solutions/starters (dev) | `npm run test:curriculum` | 1 passed, 1 skipped (prod test skipped by design) |
| All 20 JS solutions in the minified production app | `npm run test:curriculum:prod` | 1 passed |
| Authenticated draft/progress sync | `npm run test:e2e:sync` | 4 passed |
| Visual regression (7 routes × 3 viewports) | `npm run test:visual` | 21 passed |
| Production build | `npm run build` | Pass |

The 40 HTML/CSS lessons remain functional: the dev suite re-runs every HTML/CSS solution and starter, and the visual and sync suites exercise the existing workspace flows.

JAVASCRIPT TRACK COMPLETE.
