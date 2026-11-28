# ADR-0009: Email confirmation disabled

- **Status:** Accepted
- **Date:** 2026-11-27

## Context

The evaluator must be able to sign in with the demo user, or sign up, straight away. The free plan has no custom email service.

## Decision

Disable **Confirm email** in Supabase Auth, so sign-up returns a session directly. Minimum password length is 8, the same as the Zod schema.

## Consequences

- Sign-up and sign-in work immediately, with no email step.
- Email addresses are not verified; acceptable for an MVP with no sensitive data.

## Alternatives considered

- **Email confirmation:** more secure, but it needs an email service and slows down the evaluation.
