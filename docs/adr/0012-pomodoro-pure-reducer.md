# ADR-0012: Pomodoro as a pure reducer

- **Status:** Accepted
- **Date:** 2026-11-27

## Context

The Pomodoro has several phases (`idle → focus → shortBreak | longBreak → focus…`), a long break every N focus blocks, pauses, skips and stops, and only focus time is saved (business rules 3 and 4).

## Decision

Implement it as a pure state machine, `pomodoroReducer(state, event)` in `src/lib/time/`, used with `useReducer` inside `usePomodoro`. Each block has a target `endsAt`, and time always comes from timestamps.

## Consequences

- Every transition is unit-tested without React.
- The hook only handles side effects: storage, sound, notifications and saving.

## Alternatives considered

- **Several `useState` calls and effects:** hard to follow and easy to break.
