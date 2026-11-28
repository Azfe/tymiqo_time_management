# ADR-0017: Unit tests on the pure core, no component tests

- **Status:** Accepted
- **Date:** 2026-11-28

## Context

Time is limited, and the logic most likely to fail is time maths: pauses, the 60-second rule, Pomodoro transitions, time zones and week boundaries.

## Decision

Vitest unit tests for every function in `src/lib/time/` and every Zod schema in `src/lib/validation/` (`environment: 'node'`, `src/**/*.test.ts`). Tests use fixed dates and pass `now` as a parameter, and `src/lib/time/` never calls `Date.now()`. There are no React component tests: components are reviewed by the Testing agent and by the manual test cases. Playwright is optional and needs the user's approval.

## Consequences

- Fast, deterministic tests that run before every commit and on every Vercel build.
- UI regressions rely on the Testing agent review and the manual cases (CP and UX).

## Alternatives considered

- **Testing Library component tests:** slower to write and maintain, for little extra coverage here.
- **Playwright from the start:** valuable, but it adds setup and a dependency during the sprint.
