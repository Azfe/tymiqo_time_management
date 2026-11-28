# ADR-0003: TypeScript strict with generated database types

- **Status:** Accepted
- **Date:** 2026-11-27

## Context

Most of the code is written by AI agents. Type errors should fail fast, before runtime or production.

## Decision

TypeScript in `strict` mode. Database types are generated with `npm run db:types` into `src/types/database.ts` (never edited by hand), and the Supabase clients are typed with `Database`. `npm run typecheck` runs before every commit and on every Vercel build.

## Consequences

- Queries and actions are checked against the real schema; schema changes surface as type errors.
- Types must be regenerated after each migration.

## Alternatives considered

- **JavaScript:** faster to start, but errors appear at runtime and agents get less feedback.
