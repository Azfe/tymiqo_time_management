# ADR-0002: Supabase with `@supabase/ssr` (cookie sessions)

- **Status:** Accepted
- **Date:** 2026-11-27

## Context

The technical test requires a free database (Firebase or Supabase), and the app needs email/password authentication and per-user data isolation.

## Decision

Use **Supabase** (Postgres + Auth, free plan) through `@supabase/ssr`, with the session stored in `httpOnly` cookies. Every table has **Row Level Security**, and the app only uses the **publishable key**. The `service_role` / `sb_secret_` key is never used.

## Consequences

- Auth, database and RLS for free; data stays isolated even if application code fails.
- A relational schema with `check` constraints enforces business rules in the database (defence in depth).
- Free projects pause after ~7 days of inactivity: the project must be reactivated before and during the evaluation.

## Alternatives considered

- **Firebase:** its document model and security rules fit worse with relational data (sessions ↔ categories) and SQL constraints.
