# ADR-0019: Idempotent Pomodoro saves with a client-generated session id

- **Status:** Accepted
- **Date:** 2026-11-30

## Context

A Pomodoro focus block is saved automatically when it ends (RF-13), not from a click. The end can be processed by more than one tab of the same browser, and a failed save can be retried ("Reintentar"), so the same block could be inserted twice.

## Decision

- When a focus block starts, the client generates its session id with `crypto.randomUUID()` and keeps it with the block in `tymiqo:timer`.
- `saveSession` accepts that optional `id` (validated as a uuid) and inserts it as the primary key of `sessions`.
- A `23505` unique violation on that insert means the block was already saved. The action reads the row back under RLS and returns `ok` with its stored duration.
- No schema change: `sessions.id` is a uuid primary key with a default, and the RLS policy only checks `user_id = auth.uid()`. A plain insert (no upsert) cannot overwrite or read another user's row.

## Consequences

- Saving a block is safe to repeat: two tabs or a double retry store one session.
- Completed blocks whose save failed stay pending in `localStorage` while the break continues, and are retried without risk of duplicates.
- The stopwatch does not send an id yet (a rare double retry from two tabs could still duplicate a stopwatch session). It can adopt the same mechanism later.

## Alternatives considered

- **A unique constraint on `(user_id, started_at)`:** needs a migration and still lets two tabs race.
- **A cross-tab lock (Web Locks / BroadcastChannel):** more moving parts, and it does not cover retries after a reload.
