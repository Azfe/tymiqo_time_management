# ADR-0010: Light layered architecture with a pure core

- **Status:** Accepted
- **Date:** 2026-11-27

## Context

Three tables, a one-week sprint and AI agents that need clear, checkable boundaries.

## Decision

A modular monolith with a **light layered architecture** and a **functional core**. Dependencies always point down:

```txt
pages & components ──► hooks ──► lib/time
        │                           ▲
        ├─(Server Components)─► lib/data ──► Supabase
        └─(forms, buttons)───► actions ───► lib/validation, lib/time, Supabase
```

- Pages and components never import Supabase.
- Only `src/lib/data/` and `src/actions/` use Supabase.
- `src/lib/time/` imports nothing from React, Next.js or Supabase.

## Consequences

- Business logic is tested without a database or a UI.
- The Testing agent can check the rule with simple searches (guidelines G4).

## Alternatives considered

- **Full Clean or hexagonal architecture** (repositories, dependency injection): too much structure for this size.
- **DDD, CQRS or microservices:** meant for large domains or teams.
- **A global state library** (Redux, Zustand): data comes from the server and the timer is local state.
