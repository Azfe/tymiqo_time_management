# Tymiqo

Tymiqo is a web app to track study or work time. It offers a free stopwatch and a Pomodoro timer, sessions organised by category, a history with filters, progress statistics and daily/weekly goals, all with a calm, non-judgemental tone. The user interface is in Spanish.

- **Production:** https://www.tymiqo.es
- **Project board:** https://github.com/users/Azfe/projects/4

## Demo

| User               | Content                                                                        |
| ------------------ | ------------------------------------------------------------------------------ |
| `demo@tymiqo.app`  | Sample categories, sessions for the last 7 days and goals (3 h/day, 15 h/week) |
| `demo2@tymiqo.app` | Empty account, useful to check that users only see their own data              |

The passwords are delivered separately with the submission. They are never stored in this repository.

## Features

| Area           | What you can do                                                                        | Requirements  |
| -------------- | -------------------------------------------------------------------------------------- | ------------- |
| Authentication | Sign up, log in and log out; private routes redirect to `/login`                       | RF-01 – RF-03 |
| Categories     | Create, edit and delete categories with a colour from an accessible palette            | RF-04, RF-05  |
| Stopwatch      | Start, pause, resume and stop; optional category and note; survives a reload           | RF-05 – RF-09 |
| Pomodoro       | 25 / 5 / 15 min cycles (configurable), sound and browser notice when a block ends      | RF-10 – RF-13 |
| History        | Sessions newest first, filters by date range and category, delete with confirmation    | RF-14 – RF-16 |
| Statistics     | Totals for today and this week, hours per day (last 7 days), split by category, streak | RF-17 – RF-20 |
| Goals          | Daily and weekly goal in hours, with progress on the dashboard                         | RF-21, RF-22  |

All 22 functional requirements (RF-01 – RF-22) are implemented. The full table with acceptance criteria is in [`CLAUDE.md`](CLAUDE.md).

Business rules: sessions shorter than 1 minute are discarded with a notice; only Pomodoro focus blocks are saved (breaks never count); deleting a category keeps its sessions as "Sin categoría"; days and weeks use the user's time zone and weeks start on Monday.

## Stack

| Layer     | Technology                                                                                        |
| --------- | ------------------------------------------------------------------------------------------------- |
| Framework | Next.js 16.4 (App Router, Server Components, Server Actions, `src/proxy.ts`), React 19.3          |
| Language  | TypeScript 5 (strict)                                                                             |
| UI        | Tailwind CSS 4.3, shadcn/ui (Base UI, `base-nova` style), Lucide icons, Geist font, Sonner toasts |
| Charts    | Recharts 3 through shadcn/ui charts                                                               |
| Forms     | React Hook Form 7 + Zod 4 (schemas shared by client and server)                                   |
| Dates     | date-fns 4 + `@date-fns/tz`                                                                       |
| Backend   | Supabase (Postgres with RLS + Auth with email and password) via `@supabase/ssr`                   |
| Quality   | Vitest 5, ESLint 9 (`eslint-config-next`), Prettier 3                                             |
| Hosting   | Vercel (Hobby)                                                                                    |

## Architecture

A light layered architecture where dependencies always point down:

```txt
pages & components ──► hooks ──► lib/time (pure core)
        │                           ▲
        ├─(Server Components)─► lib/data ──► Supabase
        └─(forms, buttons)───► actions ───► lib/validation, lib/time, Supabase
```

- **Reads** live in `src/lib/data/` (`server-only`) and are called from Server Components. **Writes** are Server Actions in `src/actions/`, validated with the same Zod schemas as the forms and returning a typed `ActionResult`.
- **Pure core:** `src/lib/time/` holds the timer, Pomodoro reducer, time zone and statistics logic as pure functions (`now` is always a parameter), each with unit tests.
- **Timer state** lives in the browser in one `localStorage` key, `tymiqo:timer`, so a running session survives a reload. Displayed time is computed from timestamps (`now − startedAt − pauses`), never by counting `setInterval` ticks.
- **Security:** RLS is enabled on every table (`user_settings`, `categories`, `sessions`). Private routes are protected twice: `src/proxy.ts` refreshes the session and redirects, and the `(app)` layout checks the user with `getCurrentUser()` (`supabase.auth.getClaims()`).

```txt
src/
├─ app/              # (public): landing, login, signup · (app): dashboard, history, stats, categories, settings
├─ actions/          # Server Actions (auth, categories, sessions, settings)
├─ components/       # ui/ (shadcn), forms/, timer/, stats/, history/, categories/, settings/, layout/, auth/
├─ hooks/            # Timer stores and hooks (stopwatch, Pomodoro, notices…)
├─ lib/
│  ├─ data/          # Server-only reads
│  ├─ supabase/      # Browser, server and proxy clients
│  ├─ time/          # Pure functions + Vitest tests
│  ├─ validation/    # Zod schemas + tests
│  └─ db-errors.ts   # Postgres / Auth errors mapped to Spanish messages
├─ types/database.ts # Generated by Supabase
└─ proxy.ts          # Session refresh + route protection
supabase/
├─ migrations/       # SQL schema with RLS policies
└─ seed.sql          # Demo data
docs/
├─ adr/              # Architecture Decision Records
└─ testing.md        # Test strategy, test cases and execution log
```

Key decisions are recorded in [`docs/adr/`](docs/adr/README.md), for example:

- [ADR-0001](docs/adr/0001-server-actions-for-writes.md) Server Actions for writes
- [ADR-0006](docs/adr/0006-timer-state-in-localstorage.md) Timer state in `localStorage`, not in the database
- [ADR-0007](docs/adr/0007-statistics-in-typescript.md) Statistics computed in TypeScript
- [ADR-0010](docs/adr/0010-layered-architecture-pure-core.md) Light layered architecture with a pure core
- [ADR-0012](docs/adr/0012-pomodoro-pure-reducer.md) Pomodoro as a pure reducer
- [ADR-0018](docs/adr/0018-proxy-and-layout-auth-check.md) Route protection in `proxy.ts` plus a layout check

## Getting started

Prerequisites: Node.js 20.9 or later (the project uses Node 24, see `.nvmrc`), npm and a Supabase project.

```bash
npm install
cp .env.example .env.local
```

Fill `.env.local` with the values from your Supabase project (**Project Settings → API**):

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Only the publishable key is used. Never use the `service_role` / `sb_secret_` key.

```bash
npm run dev
```

The app runs at http://localhost:3000.

## Database

The schema lives in `supabase/migrations/`: tables `user_settings`, `categories` and `sessions`, RLS policies, and a trigger that creates the settings row of each new user (default time zone `Europe/Madrid`, Pomodoro 25 / 5 / 15 min).

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push --remote   # apply migrations to the linked project
npm run db:types                # regenerate src/types/database.ts
```

In **Authentication → Sign In / Providers → Email**, disable **Confirm email**, so a new user lands on the dashboard right after signing up ([ADR-0009](docs/adr/0009-email-confirmation-disabled.md)).

### Demo data

1. Create the user `demo@tymiqo.app` in **Authentication → Users** (the trigger creates its settings row).
2. Run [`supabase/seed.sql`](supabase/seed.sql) in the **SQL Editor**.

The seed fails if the demo user does not exist. It deletes the demo user's existing sessions and categories, sets its goals to 3 h per day and 15 h per week, creates three categories (Programación, Inglés, Lectura) and inserts free and Pomodoro sessions for each of the 7 days before today (computed in `Europe/Madrid`). Today is left empty so the timer can be tried from zero. It can be run again to refresh the dates.

## Scripts

| Script               | What it does                                                        |
| -------------------- | ------------------------------------------------------------------- |
| `npm run dev`        | Start the development server                                        |
| `npm run build`      | Production build                                                    |
| `npm run start`      | Serve the production build                                          |
| `npm run lint`       | ESLint                                                              |
| `npm run typecheck`  | Generate route types (`next typegen`) and run `tsc --noEmit`        |
| `npm run test`       | Run the unit tests once (Vitest)                                    |
| `npm run test:watch` | Run the unit tests in watch mode                                    |
| `npm run format`     | Format the repository with Prettier                                 |
| `npm run check`      | Lint + typecheck + unit tests; must pass before any commit          |
| `npm run db:types`   | Regenerate `src/types/database.ts` from the linked Supabase project |

## Testing

- `npm run check` runs ESLint, the TypeScript check and the Vitest unit tests. The tests cover the pure core in `src/lib/time/` (with fixed dates, including daylight-saving days of 23 and 25 hours) and the Zod schemas in `src/lib/validation/`.
- There are no React component tests ([ADR-0017](docs/adr/0017-no-react-component-tests.md)): the logic that can fail lives in the pure core.
- The manual test plan (functional and UX cases per epic) and the execution log of every run are in [`docs/testing.md`](docs/testing.md).

## How it was built: the 3 agents

Tymiqo was built with Claude Code and three agents:

| Agent        | File                                                     | Role                                                                                     |
| ------------ | -------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Orchestrator | [`CLAUDE.md`](CLAUDE.md)                                 | Picks the next requirement, briefs the other agents, commits and tracks the backlog      |
| `develop`    | [`.claude/agents/develop.md`](.claude/agents/develop.md) | Implements the task following the layer rules and conventions                            |
| `testing`    | [`.claude/agents/testing.md`](.claude/agents/testing.md) | Reviews the change against guidelines G1–G8 and answers `APPROVED` or a list of failures |

The loop for every task:

1. The orchestrator picks the next unchecked requirement from the epic's GitHub issue.
2. `develop` implements it and runs `npm run check` and `npm run build`.
3. `testing` reviews the changed files against its guidelines (acceptance criteria, checks, security, layers, code quality…). Failures go back to `develop`, for up to 3 review rounds before asking the human.
4. After `APPROVED`, the orchestrator makes one Conventional Commit and ticks the requirement in the issue.

The backlog is one GitHub issue per epic (E0–E8) on the [project board](https://github.com/users/Azfe/projects/4) ([ADR-0015](docs/adr/0015-backlog-in-github-projects.md)). Each epic has its own branch; when it is complete, the branch is pushed for a Vercel preview, the human runs the epic's manual test cases, the results are recorded in `docs/testing.md` and a pull request with `Closes #<issue>` is opened. The orchestrator commits, but only the human merges pull requests ([ADR-0016](docs/adr/0016-orchestrator-commits-human-merges.md)).

## Deployment

- Hosted on Vercel; every deploy runs `npm run check && npm run build`, so a failing check never reaches production.
- Environment variables in Vercel: only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- Production has no Deployment Protection, so https://www.tymiqo.es is publicly reachable.

## Security

- No keys, tokens or passwords in the repository: `.env.local` is git-ignored and `.env.example` only lists the variable names.
- Only the Supabase publishable key is used; the `service_role` / `sb_secret_` key is never used.
- RLS on every table; `user_id` is set by the database (`default auth.uid()`), never taken from the client.
- The server reads the user with `supabase.auth.getClaims()` (verified JWT), never `getSession()`.
- Database and Auth errors are mapped to Spanish messages; raw Supabase messages are never shown.

## Known limitations

- One active timer per browser: the timer state lives in `localStorage` and is not shared between devices ([ADR-0006](docs/adr/0006-timer-state-in-localstorage.md)).
- Statistics are computed in TypeScript over a window of up to one year and 1000 sessions ([ADR-0007](docs/adr/0007-statistics-in-typescript.md)).
- A session counts on the day it starts, even if it ends after midnight.
- Browser notifications depend on the browser permission and the operating system settings (for example, Windows "Do not disturb" hides them).
- The theme (Sistema, Claro or Oscuro, chosen in Ajustes) is stored per browser in `localStorage` and does not follow the user to other devices ([ADR-0020](docs/adr/0020-theme-with-next-themes.md)).

## License

[MIT](LICENSE)
