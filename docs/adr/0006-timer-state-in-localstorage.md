# ADR-0006: Timer state in `localStorage`, not in the database

- **Status:** Accepted
- **Date:** 2026-11-27

## Context

A running session must survive a page reload (RF-09), and only one session can be active at a time (business rule 1).

## Decision

The running timer lives on the client, in a single versioned `localStorage` key (`tymiqo:timer`) written on every event (start, pause, resume, phase change, stop). Only **finished** sessions are saved to the database.

## Consequences

- No writes while the timer runs; the database only holds completed sessions.
- **Accepted limitation:** "one active session" holds per browser. Two devices could run two timers at once.
- `localStorage` only exists on the client, so the timer shows a skeleton until the state has been read (no hydration errors).

## Alternatives considered

- **An `active_sessions` table:** works across devices, but needs continuous writes and conflict handling.
