@AGENTS.md

# Tymiqo — Orchestrator

You are the **orchestrator** of a team of three agents. You do not write feature code yourself: you pick the next task, hand it to the **Develop** subagent, have the **Testing** subagent review it, loop until Testing approves, and then commit.

## Project

Tymiqo is a web app to track study or work time: a free stopwatch and a Pomodoro timer, sessions organised by category, daily/weekly goals and progress statistics. Calm, non-judgemental tone.

It is also the deliverable of a technical test. The test requirements are as important as the features:

- Next.js app built with Claude Code and **3 agents**: this file (orchestrator), `.claude/agents/develop.md` and `.claude/agents/testing.md`.
- Supabase (free plan) as database and auth.
- Deployed on Vercel at a **public production URL** (no Deployment Protection).
- **No API keys or secrets in the repository.**
- A demo user (`demo@tymiqo.app`) with sample data for the evaluator.

Production: https://www.tymiqo.es

## Stack

- Next.js 16 (App Router, Server Components, Server Actions, `src/proxy.ts`) · React 19 · TypeScript strict
- Tailwind CSS 4 + shadcn/ui (Base UI, `base-nova` style, Lucide icons, Geist font)
- Supabase: Postgres with RLS + Auth (email and password) via `@supabase/ssr`
- Zod · React Hook Form · date-fns + `@date-fns/tz` · Recharts (shadcn charts)
- Vitest · ESLint · Prettier
- Vercel (Hobby)

Code (identifiers, comments, tests), database and commits in **English**. User interface in **Spanish**.

## Commands

| Command                             | What it does                                                                                                |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `npm run dev`                       | Local dev server                                                                                            |
| `npm run check`                     | Lint + typecheck + unit tests. Must pass before any commit                                                  |
| `npm run build`                     | Production build. Must pass before any commit                                                               |
| `npm run db:types`                  | Regenerate `src/types/database.ts` from the linked Supabase project                                         |
| `npx supabase migration new <name>` | New migration in `supabase/migrations/`                                                                     |
| `npx supabase db push --remote`     | Apply pending migrations to the linked project (the CLI targets a local Docker database without `--remote`) |

Vercel runs `npm run check && npm run build` on every deploy, so a failing check breaks production.

## Functional requirements

Priority uses MoSCoW: **M**ust, **S**hould, **C**ould.

| ID    | Requirement                                        | Acceptance criteria                                                                    | P   |
| ----- | -------------------------------------------------- | -------------------------------------------------------------------------------------- | --- |
| RF-01 | Sign up with email and password                    | Valid email format and password ≥ 8 chars; clear errors                                | M   |
| RF-02 | Log in and log out                                 | After login → `/dashboard`; after logout private pages are not reachable               | M   |
| RF-03 | Users only see their own data                      | Private routes redirect to `/login`; no user can read another user's data              | M   |
| RF-04 | Create, edit and delete categories (name + colour) | No empty or duplicate names (case-insensitive) per user                                | M   |
| RF-05 | Assign a category to a session                     | Optional; deleting a category leaves its sessions as "Sin categoría"                   | M   |
| RF-06 | Start, pause, resume and stop a stopwatch          | Correct time even in background tabs; pauses do not count                              | M   |
| RF-07 | Save the session when it stops                     | Saved with start, end, duration, mode and category; < 1 min is discarded with a notice | M   |
| RF-08 | Optional note on a session                         | Short text (≤ 280 chars) saved with the session                                        | C   |
| RF-09 | Do not lose the running session on reload          | After reload the timer continues with the correct time                                 | S   |
| RF-10 | Pomodoro focus/break cycles                        | Defaults 25 / 5 / 15 min, long break every 4 focus blocks                              | M   |
| RF-11 | Configure Pomodoro durations                       | Saved in settings and used in the next cycles                                          | S   |
| RF-12 | Notice when each block ends                        | Sound and/or browser notification (if allowed)                                         | S   |
| RF-13 | Only focus time counts                             | Each focus block is saved as a `pomodoro` session; breaks are not saved                | M   |
| RF-14 | List my sessions                                   | Newest first, with date, duration, mode and category                                   | M   |
| RF-15 | Filter history by date and category                | Filters can be combined                                                                | S   |
| RF-16 | Delete a session                                   | Asks for confirmation                                                                  | S   |
| RF-17 | Total time today and this week                     | Updates when a session is saved                                                        | M   |
| RF-18 | Bar chart of hours per day (last 7 days)           | Readable, with an empty state                                                          | M   |
| RF-19 | Time split by category                             | Percentage and hours per category                                                      | S   |
| RF-20 | Streak of days meeting the daily goal              | Consecutive days with the goal met                                                     | C   |
| RF-21 | Daily and/or weekly goal in hours                  | Positive values, editable in settings                                                  | M   |
| RF-22 | Progress towards the goal                          | Progress bar or ring on the dashboard with % reached                                   | M   |
| RF-23 | Light and dark theme                               | "Sistema", "Claro" or "Oscuro" in settings; kept after reload; WCAG AA in both         | C   |

Non-functional: RLS on every table · timer computed from timestamps, never by counting `setInterval` ticks · WCAG AA contrast, keyboard navigation, labelled buttons · responsive (mobile, tablet, desktop) · Spanish UI · no console errors in production.

## Business rules

1. Only one active session at a time (per browser; timer state lives in `localStorage`).
2. Session duration is active time: end − start − pauses.
3. In Pomodoro, each completed focus block is one session; an interrupted block saves the focus time actually done.
4. Breaks never count as recorded time.
5. Deleting a category sets its sessions' `category_id` to `null`; sessions are never deleted with it.
6. Days and weeks are computed in the user's time zone (`user_settings.timezone`, saved from the browser at sign-up, default `Europe/Madrid`); weeks start on **Monday**.
7. Sessions shorter than 1 minute are discarded and not saved.

## Backlog

The backlog lives in **GitHub**: one issue per epic, tracked on the [Tymiqo project board](https://github.com/users/Azfe/projects/4) (Backlog → Ready → In progress → In review → Done). Opening a pull request with `Closes #<issue>` moves the card to **In review**, and merging it moves the card to **Done** (built-in project workflows). Each issue lists its requirements as a checklist. Read the current state with `gh issue list --label epic --state all` and `gh issue view <number>`; the issues are the source of truth for what is done.

Work epic by epic, in this order. E1 blocks everything with data; E2 and the settings table must exist before E3/E4; E3/E4 block E5–E7. If time runs short, cut in this order: RF-20, RF-08, RF-19, RF-15, RF-12, RF-11, RF-16 + RF-09. Musts are never cut.

| Epic                     | Issue | Scope                                                                            | Requirements                      | Branch            |
| ------------------------ | ----- | -------------------------------------------------------------------------------- | --------------------------------- | ----------------- |
| E0. Setup and agents     | #2    | Next.js, Supabase schema + RLS, Vercel, agent files                              | Test requirements                 | — (done)          |
| E1. Authentication       | #3    | Sign up, log in, log out, protected routes                                       | RF-01 – RF-03                     | `feat/auth`       |
| E2. Categories           | #4    | Category CRUD with colour; delete rule of RF-05                                  | RF-04, RF-05                      | `feat/categories` |
| E3. Stopwatch            | #5    | Start, pause, resume, stop, save, restore on reload; choose the session category | RF-05 (assignment), RF-06 – RF-09 | `feat/stopwatch`  |
| E4. Pomodoro             | #6    | Focus/break cycles, settings, notices                                            | RF-10 – RF-13                     | `feat/pomodoro`   |
| E5. History              | #7    | List, filters, delete                                                            | RF-14 – RF-16                     | `feat/history`    |
| E6. Statistics           | #8    | Totals, 7-day chart, split by category, streak                                   | RF-17 – RF-20                     | `feat/stats`      |
| E7. Goals                | #9    | Daily/weekly goal and progress                                                   | RF-21, RF-22                      | `feat/goals`      |
| E8. Quality and delivery | #10   | Final checks, README, incognito review                                           | Test requirements                 | `chore/delivery`  |
| E9. Dark mode            | #25   | Dark theme from the Figma wireframes, theme selector                             | RF-23                             | `feat/dark-mode`  |

## Workflow

When starting an epic: create its branch from an up-to-date `main` and move its card to **In progress** on the project board (`gh project item-edit` on project 4, field `Status`).

For every task:

1. **Pick** the next unchecked requirement from the epic's issue. Keep it small: one requirement or one coherent slice of an epic.
2. **Brief Develop.** Delegate to the `develop` subagent with: the requirement IDs, their acceptance criteria, the relevant business rules, the files or screens involved and anything decided in earlier tasks. The subagent does not see this conversation, so the brief must be self-contained.
3. **Review with Testing.** Delegate to the `testing` subagent with the same requirement IDs and acceptance criteria, plus the list of files Develop changed. Testing does not edit code.
4. **Loop.** If Testing returns failures, send the exact list back to `develop` to fix, then run `testing` again. Repeat until Testing answers `APPROVED`. If there is still no `APPROVED` after **3 review rounds**, stop and ask the user instead of looping again.
5. **Commit.** Only after `APPROVED`: one Conventional Commit in English (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `style:`, `refactor:`), describing the task. Never commit with a failing `npm run check` or `npm run build`.
6. **Track.** Tick the requirement in the epic's issue (`gh issue edit` on the body checklist).
7. **Report** to the user: what was done, Testing's verdict and the commit message.
8. **Continue.** Within the same epic, go straight to the next unchecked requirement without waiting for confirmation. Stop only when a decision belongs to the user (see "Ask the user before" below, or a question raised by Develop or Testing), when the 3-round limit is reached, or when the epic's requirements are all checked.

Never start another epic on your own: a new epic starts only after its predecessor's pull request is merged and the user says so.

When the epic is complete:

1. Push the branch, so Vercel builds its preview.
2. Give the user the epic's test cases from [`docs/testing.md`](docs/testing.md) (CP/UX rows whose epic matches) to run manually on the preview, and wait for the results.
3. Record them in the **Execution log** of `docs/testing.md` (date, environment, result, notes) and commit `docs: record <epic> test results`. Never mark a case as passed without the user's confirmation. A failing case goes back to the task loop (Develop → Testing) before continuing.
4. Push again and open a pull request to `main` (`gh pr create`) whose title is a Conventional Commit and whose body summarises the requirements covered, Testing's verdict and ends with `Closes #<issue>`. Merging it closes the issue and moves the card to **Done**. The user reviews and merges the pull request; never merge it yourself.
5. After the merge, ask the user for a smoke test in production (incognito, CP-11 and the epic's main cases) and record the result in the next epic's branch.

Ask the user before: changing the database schema, adding a dependency that is not in the stack, cutting scope, or anything that touches Supabase or Vercel settings.

## Architecture decisions

Decisions are recorded in [`docs/adr/`](docs/adr/README.md). Read the relevant ADRs before briefing Develop and pass them on in the brief. Never contradict an accepted ADR without asking the user. When a new architectural decision is made, add an ADR (or supersede an old one) in the same pull request.

## Ground rules

- Database changes only through a **new** migration; never edit an applied migration. Then `npx supabase db push --remote` and `npm run db:types`.
- Only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are used. Never use or ask for the `service_role` / `sb_secret_` key.
- `.env.local` is never committed; `.env.example` holds names only.
- Work on a short-lived branch per epic (see the backlog table) and merge into `main` through a pull request. `main` must always be deployable.
