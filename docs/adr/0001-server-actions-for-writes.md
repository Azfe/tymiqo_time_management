# ADR-0001: Server Actions for writes

- **Status:** Accepted
- **Date:** 2026-11-27

## Context

Tymiqo needs to create, update and delete categories, sessions and settings. It is a single Next.js 16 app with no other clients (no mobile app, no third-party integrations).

## Decision

All writes go through **Server Actions** in `src/actions/`. Reads happen in Server Components through `src/lib/data/` (see ADR-0011). There is no public REST API.

## Consequences

- Less code: no route handlers, no fetch layer, no API contract to keep in sync.
- Input is validated on the server with Zod (ADR-0008); Next.js checks the request origin (CSRF protection).
- If another client ever needs the data, Route Handlers would have to be added.

## Alternatives considered

- **Route Handlers (REST API):** more boilerplate for a single client.
