# ADR-0016: The orchestrator commits, a human merges

- **Status:** Accepted
- **Date:** 2026-11-28

## Context

The technical test evaluates a team of three agents. The workflow must show the Develop → Testing loop while keeping human control over `main`.

## Decision

The orchestrator makes one Conventional Commit per task, **only after Testing answers `APPROVED`** and with `npm run check` and `npm run build` passing. When the epic is complete, it pushes the branch and opens a pull request. **The user reviews and merges it**; the orchestrator never merges.

## Consequences

- Each commit matches one approved requirement, so the history documents the agent loop.
- The human gate is the pull request review, as in a professional team.
- `main` only changes through pull requests and stays deployable.

## Alternatives considered

- **The user commits by hand:** breaks the automated loop and tends to mix tasks in one commit.
- **The orchestrator also merges:** removes human review of `main`.
