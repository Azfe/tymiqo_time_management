# ADR-0005: Charts with shadcn/ui charts (Recharts)

- **Status:** Accepted
- **Date:** 2026-11-27

## Context

Statistics need a 7-day bar chart and a split by category.

## Decision

Use the **shadcn/ui Chart** components (Recharts underneath), styled with the theme tokens. Every chart also shows its data as text or a list.

## Consequences

- Charts match the design system without an extra library.
- Recharts renders on the client, so chart components are Client Components that receive their data as props.

## Alternatives considered

- **Chart.js:** canvas-based, harder to style with the tokens and less accessible.
