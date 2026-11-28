# ADR-0004: Tailwind CSS + shadcn/ui

- **Status:** Accepted
- **Date:** 2026-11-27

## Context

The UI must be accessible (WCAG AA, keyboard), responsive and on brand, and it has to be built in a one-week sprint.

## Decision

Tailwind CSS 4 with **shadcn/ui** (`base-nova` style on Base UI, Lucide icons, Geist font). Brand colours are theme tokens in `src/app/globals.css`; components never hard-code hex values (category colours are the only exception, since they are data).

## Consequences

- Accessible primitives (dialogs, selects, tabs) out of the box; the code lives in the repo and can be adapted.
- `base-nova` has no classic `Form` component (see ADR-0014).

## Alternatives considered

- **CSS Modules** or **plain Tailwind:** more work to reach the same accessibility level.
