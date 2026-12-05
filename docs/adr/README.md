# Architecture Decision Records

Each file records one significant decision: its context, the decision, its consequences and the alternatives considered (format by Michael Nygard).

## Index

| ADR                                                  | Decision                                                     | Status   | Date       |
| ---------------------------------------------------- | ------------------------------------------------------------ | -------- | ---------- |
| [0001](0001-server-actions-for-writes.md)            | Server Actions for writes                                    | Accepted | 2026-11-27 |
| [0002](0002-supabase-with-ssr-cookies.md)            | Supabase with `@supabase/ssr` (cookie sessions)              | Accepted | 2026-11-27 |
| [0003](0003-typescript-with-generated-types.md)      | TypeScript strict with generated database types              | Accepted | 2026-11-27 |
| [0004](0004-tailwind-and-shadcn-ui.md)               | Tailwind CSS + shadcn/ui                                     | Accepted | 2026-11-27 |
| [0005](0005-shadcn-charts.md)                        | Charts with shadcn/ui charts (Recharts)                      | Accepted | 2026-11-27 |
| [0006](0006-timer-state-in-localstorage.md)          | Timer state in `localStorage`, not in the database           | Accepted | 2026-11-27 |
| [0007](0007-statistics-in-typescript.md)             | Statistics computed in TypeScript                            | Accepted | 2026-11-27 |
| [0008](0008-shared-zod-validation.md)                | Zod validation shared by client and server                   | Accepted | 2026-11-27 |
| [0009](0009-email-confirmation-disabled.md)          | Email confirmation disabled                                  | Accepted | 2026-11-27 |
| [0010](0010-layered-architecture-pure-core.md)       | Light layered architecture with a pure core                  | Accepted | 2026-11-27 |
| [0011](0011-data-access-layer.md)                    | Data access layer (`lib/data` and `actions`)                 | Accepted | 2026-11-27 |
| [0012](0012-pomodoro-pure-reducer.md)                | Pomodoro as a pure reducer                                   | Accepted | 2026-11-27 |
| [0013](0013-time-zone-saved-at-sign-up.md)           | User time zone saved from the browser at sign-up             | Accepted | 2026-11-28 |
| [0014](0014-own-formfield-instead-of-shadcn-form.md) | Own `FormField` instead of shadcn `Form`                     | Accepted | 2026-11-28 |
| [0015](0015-backlog-in-github-projects.md)           | Backlog in GitHub Issues and Projects                        | Accepted | 2026-11-28 |
| [0016](0016-orchestrator-commits-human-merges.md)    | The orchestrator commits, a human merges                     | Accepted | 2026-11-28 |
| [0017](0017-no-react-component-tests.md)             | Unit tests on the pure core, no component tests              | Accepted | 2026-11-28 |
| [0018](0018-proxy-and-layout-auth-check.md)          | Route protection in `proxy.ts` plus a layout check           | Accepted | 2026-11-28 |
| [0019](0019-idempotent-pomodoro-saves.md)            | Idempotent Pomodoro saves with a client-generated session id | Accepted | 2026-11-30 |
| [0020](0020-theme-with-next-themes.md)               | Light and dark theme with next-themes, stored per browser    | Accepted | 2026-12-05 |

## Adding a decision

1. Copy the structure of an existing ADR into `NNNN-short-title.md` with the next number.
2. Sections: **Status** (Proposed, Accepted, Superseded by ADR-NNNN), **Date**, **Context**, **Decision**, **Consequences**, **Alternatives considered**.
3. Add it to the index above, in the same pull request as the change it describes.
4. Never rewrite an accepted ADR to change the decision: write a new one and mark the old one as **Superseded**.
