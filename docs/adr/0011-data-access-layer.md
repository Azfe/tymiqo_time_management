# ADR-0011: Data access layer (`lib/data` and `actions`)

- **Status:** Accepted
- **Date:** 2026-11-27

## Context

Database access spread across components is hard to review and can leak into the browser bundle.

## Decision

Reads live in `src/lib/data/`, every file starts with `import 'server-only'`, and they are called from Server Components. Writes live in `src/actions/` (ADR-0001). These two folders are the only ones that import `@/lib/supabase/server`.

## Consequences

- All database access sits in two folders that are easy to review.
- `server-only` makes the build fail if a Client Component imports a read.

## Alternatives considered

- **Supabase queries inside components:** quick, but mixes concerns and risks exposing data access to the client.
