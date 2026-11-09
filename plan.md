# CodeCraft — Full Execution Plan

## Phase 1 — Baseline Freeze & Monorepo Restructure

Objective: Protect the existing application before changing its architecture.

1.1 — Audit and freeze existing project

- Inspect the complete repository.
- Record current Git state and dependencies.
- Identify all routes, components, features and data flows.
- Create a Git baseline tag.
- Do not modify application functionality.

Done: Clean baseline documented and tagged.

1.2 — Create Playwright visual baseline

- Configure Playwright.
- Capture every existing route.
- Test desktop, tablet and mobile viewports.
- Save screenshots and establish comparison infrastructure.

Done: Complete visual regression baseline exists.

1.3 — Create monorepo structure

- Introduce npm workspaces.
- Create `apps/web`, `apps/api`, `packages/shared`.
- Prepare workspace configurations.

Done: Monorepo installs successfully.

1.4 — Move existing React application

- Move existing application into `apps/web`.
- Preserve routes, assets, configurations and functionality.
- Update import paths and scripts.

Done: Existing application works from its new location.

1.5 — Verify restructure

- Run production build.
- Run TypeScript checks.
- Compare all Playwright screenshots against baseline.

Done: Zero visual differences.

## Phase 2 — Backend Foundation

Objective: Establish a secure, stateless API and database.

2.1 — Initialize API application

- Set up Node 20.
- Configure Fastify and TypeScript.
- Create API directory architecture.

Done: API starts successfully.

2.2 — Configure shared package

- Create shared types.
- Add common enums and constants.
- Configure package exports.

Done: Both applications can import shared definitions.

2.3 — Configure Supabase connection

- Configure Drizzle ORM.
- Configure Supabase Postgres pooler.
- Disable prepared statements.
- Add environment-based configuration.

Done: API connects to Supabase.

2.4 — Design database schema\
Create tables for:

- Profiles
- Progress
- Completions
- Drafts
- Activity
- Runs

Done: Schema and relationships are defined.

2.5 — Generate and execute migrations

- Generate Drizzle migrations.
- Apply migrations.
- Verify tables and constraints.

Done: Database matches the schema.

2.6 — Implement Row Level Security

- Enable RLS on every application table.
- Deny access by default.
- Add appropriate ownership policies.
- Verify unauthorized access is rejected.

Done: Database access is protected.

2.7 — Implement JWT authentication middleware

- Verify Supabase JWTs.
- Extract authenticated user identity.
- Reject invalid or expired tokens.
- Attach identity to Fastify request context.

Done: Protected API routes authenticate correctly.

2.8 — Implement validation and error handling

- Add Zod validation.
- Standardize API error responses.
- Add request validation and safe error handling.

Done: Invalid requests receive consistent errors.

2.9 — Implement health endpoint

- Create `/health`.
- Verify actual database connectivity.
- Return appropriate health status.

Done: Health endpoint detects database availability.

2.10 — Dockerize API

- Create production Dockerfile.
- Configure environment variables.
- Ensure stateless execution.
- Verify container startup and health check.

Done: API runs successfully in Docker.

## Phase 3 — Authentication & Client Store Migration

Objective: Replace localStorage-based application data with real accounts and server synchronization.

3.1 — Configure Supabase Auth client

- Install `@supabase/supabase-js`.
- Configure browser authentication.
- Keep database access exclusively through our API.

Done: Supabase Auth initializes correctly.

3.2 — Implement registration

- Connect the existing AuthPage registration flow.
- Create real Supabase accounts.
- Handle validation and errors.

Done: New users can register.

3.3 — Implement login and logout

- Connect existing login interface.
- Manage authenticated sessions.
- Implement logout and session restoration.

Done: Authentication works across refreshes.

3.4 — Implement guest authentication

- Use Supabase anonymous sign-in.
- Create a fresh guest profile.
- Preserve existing one-click guest experience.

Done: Guest users receive independent accounts.

3.5 — Implement profile API

- Create profile retrieval and update endpoints.
- Synchronize user identity and account information.

Done: Profile data comes from the backend.

3.6 — Replace store internals

- Preserve `apps/web/src/lib/store.tsx` public interface.
- Introduce TanStack Query.
- Replace localStorage persistence with API requests.
- Implement cached and optimistic data.

Done: Existing components continue working without visual changes.

3.7 — Migrate progress tracking

- Synchronize solved challenges.
- Synchronize completed modules.
- Synchronize runs, seconds, activity and streaks.

Done: Progress persists across devices.

3.8 — Implement synchronized drafts

- Autosave editor drafts.
- Restore drafts after login and refresh.
- Handle network failures safely.

Done: Drafts synchronize with the backend.

3.9 — Migrate demo account

- Seed Sarah's demo account.
- Preserve existing demo progress and activity.
- Verify demo login.

Done: Demo account reproduces its existing experience.

3.10 — Implement legacy data import

- Detect old localStorage records.
- Offer one-time migration.
- Validate and synchronize existing progress.
- Avoid duplicate imports.

Done: Existing users do not lose their progress.

3.11 — Authentication regression verification

- Test login, registration, guest and demo.
- Test progress and draft persistence.
- Run all visual comparisons.

Done: All flows work with zero visual differences.

## Phase 4 — Secure HTML/CSS Sandbox

Objective: Harden the existing code execution environment without changing its interface or results.

4.1 — Audit existing runner

- Inspect `runner.ts`.
- Inspect `test-utils.ts`.
- Document current iframe communication and assertions.

Done: Existing runner behavior is documented.

4.2 — Implement sandbox messaging

- Introduce secure `postMessage` communication.
- Define structured request and response messages.
- Validate message origin and source.

Done: Runner communicates through the new protocol.

4.3 — Remove same-origin sandbox permission

- Remove `allow-same-origin`.
- Preserve necessary sandbox permissions.
- Ensure the application cannot access the execution document directly.

Done: Sandbox isolation is enforced.

4.4 — Move assertions into iframe

- Execute DOM and CSSOM assertions inside the iframe.
- Return assertion results through `postMessage`.
- Preserve existing `TestContext` capabilities.

Done: Assertions execute inside the isolated environment.

4.5 — Verify grading compatibility

- Test all existing 19 challenges.
- Verify solution success and starter failure.
- Verify identical results and UI behavior.

Done: Existing grading functionality remains intact.

## Phase 5 — SaaS Features

Objective: Make existing SaaS account features functional without Stripe or additional design changes.

5.1 — Implement plan management API

- Create plan retrieval and update endpoints.
- Validate allowed transitions.
- Persist plan changes.

Done: Plan changes are server-controlled.

5.2 — Connect Pricing page

- Connect existing plan switch.
- Replace local-only plan changes with API requests.
- Update cached account state optimistically.

Done: Pricing changes persist after refresh.

5.3 — Implement leaderboard backend

- Define leaderboard queries.
- Aggregate eligible user progress.
- Prevent unauthorized data exposure.

Done: Leaderboard data is generated by the API.

5.4 — Connect leaderboard interface

- Integrate leaderboard with existing components.
- Implement caching and loading behavior without visual changes.

Done: Leaderboard displays real data.

5.5 — Implement account settings

- Add profile update endpoints.
- Add account settings functionality.
- Support existing account management requirements.

Done: Account settings persist correctly.

5.6 — SaaS feature verification

- Verify plans, leaderboard and account settings.
- Test authorization.
- Run visual regression.

Done: All SaaS features work without design changes.

## Phase 6 — Complete 40-Lesson Curriculum

Objective: Expand the existing 19 challenges into a complete HTML5 and CSS3 learning platform.

6.1 — Curriculum architecture

- Define reusable lesson structures.
- Define challenge metadata.
- Preserve existing challenge IDs.
- Implement lazy-loading architecture.

Done: Curriculum infrastructure supports 40 lessons.

6.2 — HTML lessons 1–5

1. Boilerplate
2. Headings and paragraphs
3. Semantic landmarks
4. Text formatting
5. Lists

Done: Five functional lessons.

6.3 — HTML lessons 6–10\
6\. Links and anchors\
7\. Images and figure\
8\. Audio, video, iframe\
9\. Tables\
10\. Advanced tables

Done: Five functional lessons.

6.4 — HTML lessons 11–15\
11\. Form basics\
12\. Input types\
13\. Labels and accessibility\
14\. Validation attributes\
15\. Select, textarea, fieldset

Done: Five functional lessons.

6.5 — HTML lessons 16–20\
16\. Details, summary, dialog\
17\. Meta, SEO, Open Graph\
18\. ARIA\
19\. Responsive images\
20\. Capstone page

Done: All 20 HTML lessons functional.

6.6 — CSS lessons 1–5

1. Selectors
2. Specificity and cascade
3. Colors and units
4. Typography
5. Box model

Done: Five functional lessons.

6.7 — CSS lessons 6–10\
6\. Display and flow\
7\. Backgrounds and gradients\
8\. Borders and shadows\
9\. Flexbox basics\
10\. Flexbox advanced

Done: Five functional lessons.

6.8 — CSS lessons 11–15\
11\. Grid basics\
12\. Grid areas\
13\. Positioning and z-index\
14\. Pseudo-classes and pseudo-elements\
15\. Custom properties

Done: Five functional lessons.

6.9 — CSS lessons 16–20\
16\. Transitions\
17\. Transforms and animations\
18\. Media queries\
19\. Modern CSS\
20\. Capstone

Done: All 20 CSS lessons functional.

6.10 — Curriculum integrity tests

- Verify all 40 lessons exist.
- Verify every lesson has starter, solution, syntax cards and assertions.
- Verify every solution passes all assertions.
- Verify every starter fails at least one assertion.
- Verify existing challenge IDs remain unchanged.

Done: Curriculum integrity checks pass.

6.11 — Lazy-loading and progression verification

- Load content by module.
- Preserve sequential unlocking.
- Verify navigation and progress tracking.

Done: All 40 lessons load efficiently and progression works.

## Phase 7 — Performance Engineering

Objective: Optimize the platform for fast response times and concurrent users.

7.1 — Database performance

- Inspect query patterns.
- Add indexes for frequently accessed data.
- Optimize progress and leaderboard queries.

Done: Critical database queries are optimized.

7.2 — API caching

- Introduce appropriate caching.
- Prevent stale user-specific data.
- Optimize read-heavy endpoints.

Done: API reads are efficient and consistent.

7.3 — Frontend bundle optimization

- Analyze production bundle.
- Implement route-level code splitting.
- Optimize curriculum imports and assets.

Done: Smaller initial application bundle.

7.4 — API performance testing

- Create k6 load testing scripts.
- Test authentication and critical endpoints.
- Record latency, throughput and error rates.

Done: Repeatable load testing exists.

7.5 — Performance optimization verification

- Compare results against defined targets.
- Address identified bottlenecks.
- Record final benchmark results.

Done: Performance targets are measured and documented.

## Phase 8 — Security, Observability & CI/CD

Objective: Prepare CodeCraft for production deployment while keeping hosting portable.

8.1 — API security hardening

- Implement rate limiting.
- Add secure HTTP headers.
- Configure strict CORS.
- Enforce request size limits.

Done: API security controls are active.

8.2 — Authentication and authorization audit

- Audit JWT verification.
- Audit RLS policies.
- Test user isolation.
- Verify privileged operations.

Done: Users cannot access other users' data.

8.3 — Structured logging

- Add structured Fastify logging.
- Implement request IDs.
- Prevent sensitive data from entering logs.

Done: Production logs are actionable and safe.

8.4 — Error tracking

- Integrate production error tracking.
- Capture frontend and backend failures.
- Configure environment-based reporting.

Done: Application failures are observable.

8.5 — GitHub Actions CI\
Create automated workflows for:

- TypeScript checks.
- Production builds.
- Unit and integration tests.
- Curriculum integrity tests.
- Playwright visual regression.

Done: Pull requests receive automated verification.

8.6 — Supabase keep-alive workflow

- Create scheduled GitHub Action.
- Ping API `/health`.
- Verify database connectivity.
- Configure required secrets.

Done: Scheduled health checks run automatically.

8.7 — Production deployment preparation

- Finalize environment variable documentation.
- Prepare portable Docker configuration.
- Document database migrations and deployment procedures.
- Keep web and API deployment independent.

Done: CodeCraft is deployment-ready without depending on a specific hosting provider.

8.8 — Final production verification

- Run complete CI pipeline.
- Verify production builds.
- Verify authentication, API, database and curriculum.
- Compare every visual snapshot against Phase 1.
- Document outstanding issues.

Done: Production readiness verified.

## Final project acceptance criteria

## CodeCraft — Definition of Done

React application successfully migrated into the monorepo

Supabase authentication and PostgreSQL persistence functional

All browser data access goes through the authenticated API

RLS enabled and verified on every application table

Guest, demo and registered accounts working

Progress and drafts synchronized

Sandbox isolated without allow-same-origin

All 40 HTML/CSS lessons functional

Every solution passes and every starter fails at least one assertion

Pricing, leaderboard and account settings functional

Performance benchmarks documented

Security and observability implemented

CI/CD and scheduled keep-alive operational

Zero visual differences from original design baseline

Portable Docker deployment documented

## Execution rules

1. One prompt per response.
2. Antigravity must complete the current step before proceeding.
3. Failed steps receive a FIX prompt with the same step ID.
4. No unnecessary refactoring or design changes.
5. No expensive testing except at designated verification steps.
6. Every step must preserve the DESIGN LOCK.
7. Azure infrastructure is explicitly excluded from this execution.

Total: 8 phases, 50 small execution steps.

Approve this plan and I'll begin with PROMPT 1.1 — Audit and Freeze Existing Project.