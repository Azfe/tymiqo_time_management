# ADR-0007: Statistics computed in TypeScript

- **Status:** Accepted
- **Date:** 2026-11-27

## Context

The dashboard and the stats page show totals for today and this week, a 7-day chart, a split by category, a streak and goal progress, all in the user's time zone with weeks starting on Monday.

## Decision

Fetch the needed sessions in one query and compute everything with **pure functions** in `src/lib/time/` (`groupByDay`, `getDailyTotals`, `getCategorySplit`, `getStreak`, `getGoalProgress`…), each with unit tests.

## Consequences

- The logic is unit-tested with fixed dates, including daylight-saving changes.
- Fine for the expected volume; with years of data, the query window would need limits or SQL aggregates.

## Alternatives considered

- **SQL views or functions:** faster at scale, but harder to test and review.
