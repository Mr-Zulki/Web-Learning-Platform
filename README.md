# CodeCraft

> Interactive, browser-first learning platform for HTML5, CSS3 and JavaScript. Write code in a split-screen IDE, see a live responsive preview, and get instant automated feedback.

**Live demo:** [https://zulqurnainhyder.me](https://zulqurnainhyder.me)
**Demo account:** `sarah@codecraft.dev` / `codecraft` (runs locally in the browser, no backend needed)

---

## Screenshots

| Landing | Workspace (IDE) |
|---|---|
| ![Landing page](docs/screenshots/landing.png) | ![Workspace](docs/screenshots/workspace.png) |

| Roadmap | Dashboard |
|---|---|
| ![Roadmap](docs/screenshots/roadmap.png) | ![Dashboard](docs/screenshots/dashboard.png) |

---

## Features

- **Split-screen IDE** with HTML, CSS and JS tabs, syntax highlighting, line numbers and `Cmd/Ctrl + Enter` to run.
- **Live responsive preview** across desktop, tablet and mobile viewports.
- **Automated tests** check DOM, CSS and JavaScript behaviour for every challenge.
- **Sandboxed execution:** learner code runs in an opaque-origin `<iframe sandbox="allow-scripts">`, isolated from the app's DOM, cookies and tokens.
- **12 sequential modules, 60 challenges** with unlock progression, streaks, activity heatmap and achievement badges.
- **Authentication and sync** with Supabase Auth (JWT verified via JWKS) and PostgreSQL with Row-Level Security.
- **Offline-resilient sync:** a write-ahead queue retries writes after disconnects and refreshes.
- **Local demo mode:** works without a backend using `localStorage`.
- **AI Tutor** (optional) powered by Groq, with per-plan daily quotas.
- **Plans:** Free and Pro, enforced on the server.
- **Motion UI:** scroll reveals, skeleton loaders and responsive animations.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, TypeScript, Tailwind CSS, TanStack Query, React Router |
| Backend | Fastify 5, Zod, `jose` (JWT/JWKS) |
| Database | PostgreSQL, Drizzle ORM (with RLS policies) |
| Auth | Supabase Auth |
| AI | Groq (OpenAI-compatible API) |
| Testing | Playwright, `tsx --test`, k6 |
| Deployment | Vercel (single project: static web app + `/api` serverless function) |

---

## Project Structure

```
.
├── apps/
│   ├── web/                  # Frontend (React + Vite)
│   │   └── src/
│   │       ├── components/   # IDE, preview, UI and motion components
│   │       ├── content/      # 12 modules, 60 challenges
│   │       ├── lib/          # Runner, sandbox, sync queue, API client
│   │       └── pages/        # Landing, Auth, Pricing, Roadmap, Dashboard, Workspace
│   └── api/                  # Backend (Fastify + Drizzle)
│       ├── drizzle/          # SQL migrations and RLS policies
│       └── src/              # Routes, auth, DB schema, learning repository
├── packages/
│   └── shared/               # @codecraft/shared: types, constants, streak logic
├── api/                      # Vercel serverless entry (wraps the Fastify app)
├── tests/                    # Playwright E2E, curriculum and visual tests
├── load-tests/               # k6 load test scripts
├── docs/                     # Documentation and screenshots
├── .env.example              # Required environment variables (no values)
├── LICENSE
└── vercel.json
```

---

## Getting Started

### Prerequisites
- Node.js 20 or higher
- npm 9 or higher
- A Supabase project (optional. Without it, the app runs in local demo mode.)

### 1. Clone and install

```bash
git clone https://github.com/Mr-Zulki/Web-Learning-Platform.git
cd Web-Learning-Platform
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Fill in the values in `.env`. See `.env.example` for what each variable does.
Never commit `.env`.

### 3. Build the shared package

```bash
npm run build:shared
```

### 4. Run locally

In two terminals:

```bash
npm run dev        # Frontend at http://127.0.0.1:5173
npm run dev:api    # API at http://127.0.0.1:4000
```

Without Supabase variables, skip `dev:api` and use the demo account on `/auth`.

---

## Useful Scripts

| Command | Purpose |
|---|---|
| `npm run typecheck` | Type-check all workspaces |
| `npm run build` | Build shared and web packages |
| `npm run build:vercel` | Full production build (shared, API, web) |
| `npm run test:shared` | Shared unit tests |
| `npm run test:web` | Frontend unit tests |
| `npm run test:api` | API unit tests |
| `npm run test:curriculum` | Validate all 60 challenges (dev build) |
| `npm run test:curriculum:prod` | Validate all 60 challenges (production build) |
| `npm run test:visual` | Visual regression tests |
| `npm run admin:set-plan -w @codecraft/api -- <email> <free\|pro>` | Change a user's plan from the CLI |

Database migrations:

```bash
npx drizzle-kit migrate --config apps/api/drizzle.config.ts
```

Use `DIRECT_DATABASE_URL` for migrations, not the pooled `DATABASE_URL`.

---

## Deployment (Vercel)

1. Import the repository into Vercel.
2. Build command: `npm run build:vercel`. Output directory: `apps/web/dist`.
3. Add the variables from `.env.example` to the project. Set them for **Production** (and Preview if needed).
4. Add `https://<your-domain>/auth` to the Supabase Auth redirect URLs.
5. Keep `BILLING_ENABLED=false` until payments are integrated.

---

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).

## Author

Muhammad Zulqurnain Hyder 

Linkedin: https://www.linkedin.com/in/muhammad-zulqurnain-hyder-793565280/

**Muhammad Zulqurnain Hyder**
Founder, Zupra Solutions
GitHub: [@Mr-Zulki](https://github.com/Mr-Zulki) · LinkedIn: [muhammad-zulqurnain-hyder](https://linkedin.com/in/muhammad-zulqurnain-hyder-793565280)
