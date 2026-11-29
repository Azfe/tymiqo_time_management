# ADR-0015: Backlog in GitHub Issues and Projects

- **Status:** Accepted
- **Date:** 2026-11-28

## Context

The epic Kanban lived in Notion, outside the repository: the evaluator could not see it and the orchestrator could not update it.

## Decision

One GitHub issue per epic (#2–#10), with its requirements as a checklist and the labels `epic` plus a MoSCoW priority (`must`, `should`, `could`), on the public [Tymiqo project board](https://github.com/users/Azfe/projects/4) (Backlog → Ready → In progress → In review → Done, with the built-in workflows moving cards to In review when a pull request is linked and to Done when it is merged). The orchestrator reads and updates it with `gh`. Each epic has its own branch and a pull request that ends with `Closes #<issue>`. Notion keeps the analysis, the design and the setup log.

## Consequences

- Progress is visible next to the code and linked to commits and pull requests.
- The orchestrator ticks each requirement after Testing approves it.

## Alternatives considered

- **Keep the board in Notion:** invisible to the evaluator and not scriptable by the agents.
