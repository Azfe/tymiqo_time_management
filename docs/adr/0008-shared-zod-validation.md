# ADR-0008: Zod validation shared by client and server

- **Status:** Accepted
- **Date:** 2026-11-27

## Context

Forms need clear inline errors, and Server Actions must never trust their input.

## Decision

One Zod schema per form in `src/lib/validation/`, used both by the form (`zodResolver`) and by the Server Action. Messages are in Spanish. The same rules also exist in the database as `check` constraints.

## Consequences

- One source of truth for each rule; client and server messages match.
- Critical rules are protected in three layers: client, server and database.

## Alternatives considered

- **Manual validation:** duplicated and inconsistent rules.
