| CP-08 | 2026-11-30 | Vercel preview (feat/categories) | ✅ | Deleting "Lectura" kept its 3 sessions with category_id = null (Table Editor); seed re-run afterwards || CP-03 | 2026-11-30 | Vercel preview (feat/categories) | ✅ | "prueba" rejected after creating "Prueba"; error shown under the name field. Empty name, edit and delete (RF-04) also checked |# Testing

How Tymiqo is tested, and the record of the manual test runs.

## Strategy

| Level       | What it covers                                                             | How                                           | When                                                  |
| ----------- | -------------------------------------------------------------------------- | --------------------------------------------- | ----------------------------------------------------- |
| Unit        | Pure functions in `src/lib/time/` and Zod schemas in `src/lib/validation/` | Vitest (`npm run test`)                       | Every commit and every Vercel build (`npm run check`) |
| Code review | Guidelines G1–G8 on the changed files                                      | [Testing agent](../.claude/agents/testing.md) | Every task, until `APPROVED`                          |
| Integration | Business rules in client, server and database; RLS; Server Actions         | Manual, local and Vercel preview              | When each requirement is done                         |
| End to end  | Test cases below                                                           | Manual, production in an incognito window     | When each epic is closed, and in E8                   |

There are no React component tests ([ADR-0017](adr/0017-no-react-component-tests.md)): the logic that can fail lives in `src/lib/time/` and is unit-tested there with fixed dates.

## Environments and test users

| Environment | URL                                   |
| ----------- | ------------------------------------- |
| Local       | `npm run dev` → http://localhost:3000 |
| Preview     | Vercel URL of each epic branch        |
| Production  | https://www.tymiqo.es                 |

- **User A:** `demo@tymiqo.app`, with the sample data from `supabase/seed.sql`.
- **User B:** `demo2@tymiqo.app`, only for the data isolation case (CP-10).
- Passwords are never stored in the repository.

## Functional test cases

| ID    | Steps                                                             | Expected result                                                                  | RF             | Epic                                                                                                                                                                        |
| ----- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CP-01 | Sign up with a new email                                          | Lands on the dashboard with the empty state                                      | RF-01          | E1                                                                                                                                                                          |
| CP-02 | Log out and open `/dashboard`                                     | Redirects to `/login`                                                            | RF-02, RF-03   | E1                                                                                                                                                                          |
| CP-03 | Create a category with a name already used (different case)       | Error "Ya tienes una categoría con ese nombre"                                   | RF-04          | E2                                                                                                                                                                          |
| CP-04 | Stopwatch for 2 min with a 30 s pause                             | A 2 min session is saved                                                         | RF-06, RF-07   | E3                                                                                                                                                                          |
| CP-05 | Stopwatch for 30 s and stop                                       | Not saved; a notice is shown                                                     | RF-07          | E3                                                                                                                                                                          |
| CP-06 | Reload the page while the stopwatch runs                          | It continues with the correct time                                               | RF-09          | E3                                                                                                                                                                          |
| CP-07 | Pomodoro with a 5 min focus (set in Settings)                     | Notice at the end; 5 min session saved; break starts                             | RF-10 – RF-13  | E4                                                                                                                                                                          |
| CP-08 | Delete a category that has sessions                               | Its sessions show as "Sin categoría"                                             | RF-05          | E2                                                                                                                                                                          |
| CP-09 | Set a daily goal of 1 h and record 30 min                         | Progress shows 50 %                                                              | RF-21, RF-22   | E7                                                                                                                                                                          |
| CP-10 | User B tries to read or change user A's data                      | Sees and changes nothing of user A                                               | RF-03          | E1 – E5                                                                                                                                                                     |
| CP-11 | 2026-11-30                                                        | Production (www.tymiqo.es)                                                       | ✅             | E1 smoke test after PR #15 (2026-11-29): loads in incognito, login and logout work. E2 smoke test after PR #16: loads in incognito; create, edit and delete a category work |
| CP-12 | Sign up with an invalid email and a 7-character password          | Clear errors next to each field; no account created                              | RF-01          | E1                                                                                                                                                                          |
| CP-13 | Log in with a wrong password                                      | "Email o contraseña incorrectos"; stays on `/login`                              | RF-02          | E1                                                                                                                                                                          |
| CP-14 | Start the stopwatch and leave the tab in the background for 5 min | The time is exact when coming back                                               | RF-06          | E3                                                                                                                                                                          |
| CP-15 | Save a session with a 280-character note; try 281                 | 280 is saved; 281 shows an error                                                 | RF-08          | E3                                                                                                                                                                          |
| CP-16 | Go offline (DevTools › Offline) and stop a session                | Error toast with "Reintentar"; the timer is kept; retrying online saves it       | RF-07          | E3                                                                                                                                                                          |
| CP-17 | Pomodoro with 5 min focus until the fourth focus block            | The break after the fourth is long; no break appears in the history              | RF-10, RF-13   | E4                                                                                                                                                                          |
| CP-18 | Pomodoro with notifications blocked                               | Sound and toast still work; no console errors                                    | RF-12          | E4                                                                                                                                                                          |
| CP-19 | Stop a focus block halfway                                        | The focus time actually done is saved (if ≥ 1 min)                               | RF-13          | E4                                                                                                                                                                          |
| CP-20 | Open the history with sessions on several days                    | Newest first, grouped by day, with date, duration, mode and category             | RF-14          | E5                                                                                                                                                                          |
| CP-21 | Filter by dates and category together; reload                     | Only matching sessions; filters kept after reload                                | RF-15          | E5                                                                                                                                                                          |
| CP-22 | Delete a session and cancel; delete it and confirm                | Cancel keeps it; confirm removes it and totals go down                           | RF-16, RF-17   | E5                                                                                                                                                                          |
| CP-23 | Save a session and go back to the dashboard                       | Today and this week include the session                                          | RF-17          | E6                                                                                                                                                                          |
| CP-24 | Stats with the demo user and with a new user                      | Demo: readable 7-day chart; new user: empty state with an action                 | RF-18          | E6                                                                                                                                                                          |
| CP-25 | Check the split by category                                       | Hours and % per category (adding up to 100 %), "Sin categoría" if needed         | RF-19          | E6                                                                                                                                                                          |
| CP-26 | Meet the daily goal 2 days in a row                               | The streak shows 2 days                                                          | RF-20          | E6                                                                                                                                                                          |
| CP-27 | Set a goal of 0 or a negative value                               | Error next to the field; not saved                                               | RF-21          | E7                                                                                                                                                                          |
| CP-28 | Session crossing midnight, or recorded on Sunday night            | Counted in the right day and week of the user's time zone; weeks start on Monday | RF-17 · rule 6 | E6                                                                                                                                                                          |

## Accessibility, responsive and console

| ID    | Check                                                | Expected result                                          |
| ----- | ---------------------------------------------------- | -------------------------------------------------------- |
| UX-01 | 2026-11-30                                           | Vercel preview (feat/categories)                         | ✅  | E1 screens on feat/auth (2026-11-29); /categories: new category dialog, colour picker with arrow keys, Enter to save, Esc to close                        |
| UX-02 | Screen reader (NVDA or Narrator) on the timer        | Announces phase changes and saves, not every second      |
| UX-03 | Contrast with Lighthouse or DevTools                 | Normal text ≥ 4.5:1; `#4788F5` never used as text colour |
| UX-04 | 2026-11-30                                           | Vercel preview (feat/categories)                         | ✅  | E1 screens on feat/auth (2026-11-29), "Estadísticas" fits at 360 px; /categories: swatches wrap and dialogs fit at 360 px. Empty state checked with demo2 |
| UX-05 | Browser console in production on every screen        | No errors or hydration warnings                          |
| UX-06 | Lighthouse (mobile) on the landing and the dashboard | Accessibility ≥ 90; no serious performance issues        |

## Execution log

Filled in when each epic is closed (in its pull request) and before delivery. Result: ✅ pass · ❌ fail · ⏭️ skipped (scope cut, see the epic issue).

| ID    | Date       | Environment                | Result | Notes                                                                                                                               |
| ----- | ---------- | -------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| CP-01 | 2026-11-29 | Vercel preview (feat/auth) | ✅     | Lands on "Tu panel"                                                                                                                 |
| CP-02 | 2026-11-29 | Vercel preview (feat/auth) | ✅     |                                                                                                                                     |
| CP-03 |            |                            |        |                                                                                                                                     |
| CP-04 |            |                            |        |                                                                                                                                     |
| CP-05 |            |                            |        |                                                                                                                                     |
| CP-06 |            |                            |        |                                                                                                                                     |
| CP-07 |            |                            |        |                                                                                                                                     |
| CP-08 |            |                            |        |                                                                                                                                     |
| CP-09 |            |                            |        |                                                                                                                                     |
| CP-10 | 2026-11-29 | Supabase (RLS script)      | ✅     | E1 scope: B cannot read, edit, delete or reference A's categories/sessions (insert rejected with 42501). Re-check in the UI from E2 |
| CP-11 | 2026-11-29 | Production (www.tymiqo.es) | ✅     | E1 smoke test after merging PR #15: loads in incognito without Vercel login; login and logout work                                  |
| CP-12 | 2026-11-29 | Vercel preview (feat/auth) | ✅     |                                                                                                                                     |
| CP-13 | 2026-11-29 | Vercel preview (feat/auth) | ✅     |                                                                                                                                     |
| CP-14 |            |                            |        |                                                                                                                                     |
| CP-15 |            |                            |        |                                                                                                                                     |
| CP-16 |            |                            |        |                                                                                                                                     |
| CP-17 |            |                            |        |                                                                                                                                     |
| CP-18 |            |                            |        |                                                                                                                                     |
| CP-19 |            |                            |        |                                                                                                                                     |
| CP-20 |            |                            |        |                                                                                                                                     |
| CP-21 |            |                            |        |                                                                                                                                     |
| CP-22 |            |                            |        |                                                                                                                                     |
| CP-23 |            |                            |        |                                                                                                                                     |
| CP-24 |            |                            |        |                                                                                                                                     |
| CP-25 |            |                            |        |                                                                                                                                     |
| CP-26 |            |                            |        |                                                                                                                                     |
| CP-27 |            |                            |        |                                                                                                                                     |
| CP-28 |            |                            |        |                                                                                                                                     |
| UX-01 | 2026-11-29 | Vercel preview (feat/auth) | ✅     | E1 screens: landing, sign-up, login, navigation                                                                                     |
| UX-02 |            |                            |        |                                                                                                                                     |
| UX-03 |            |                            |        |                                                                                                                                     |
| UX-04 | 2026-11-29 | Vercel preview (feat/auth) | ✅     | E1 screens; "Estadísticas" fits at 360 px                                                                                           |
| UX-05 |            |                            |        |                                                                                                                                     |
| UX-06 |            |                            |        |                                                                                                                                     |
