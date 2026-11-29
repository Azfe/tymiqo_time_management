# ADR-0013: User time zone saved from the browser at sign-up

- **Status:** Accepted
- **Date:** 2026-11-28

## Context

Days and weeks are computed in `user_settings.timezone` (business rule 6). The `handle_new_user` trigger creates the row with the default `Europe/Madrid`, and Settings, where the user could change it, only arrives in a later epic.

## Decision

The sign-up form reads `Intl.DateTimeFormat().resolvedOptions().timeZone` when it is submitted (never during render, to avoid hydration mismatches) and sends it with the email and password; `signUp` stores it in `user_settings.timezone` right after creating the account. The value is accepted only if it is `UTC` or appears in `Intl.supportedValuesOf('timeZone')` (Node does not list `UTC` there, but browsers report it). If it is missing or invalid, the default stays and sign-up does not fail.

## Consequences

- Statistics are correct from the first session for users outside Madrid.
- One extra update after sign-up.
- A user who moves changes the time zone in Settings.

## Alternatives considered

- **Keep `Europe/Madrid` until Settings:** simpler, but days and weeks are wrong for other time zones.
- **Detect the time zone on every request:** the stored value would not be stable across devices.
