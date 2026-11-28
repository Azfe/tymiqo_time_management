# ADR-0018: Route protection in `proxy.ts` plus a layout check

- **Status:** Accepted
- **Date:** 2026-11-28

## Context

Next.js 16 replaces `middleware.ts` with `src/proxy.ts`. Private routes must redirect to `/login` (RF-03), and the server must rely on a verified user, not on an unverified cookie.

## Decision

- `src/proxy.ts` refreshes the Supabase session and redirects: private routes (`PRIVATE_ROUTES`) go to `/login` without a user, and `/`, `/login` and `/signup` go to `/dashboard` with one.
- The `(app)` layout checks the user again with `getCurrentUser()` as a second barrier.
- Server code reads the user with `supabase.auth.getClaims()`, which verifies the JWT, and never with `getSession()`.

## Consequences

- Defence in depth: the proxy, the layout and RLS each block access on their own.
- Every new private route must be added to `PRIVATE_ROUTES`.

## Alternatives considered

- **Proxy only:** a single point of failure.
- **`getSession()` on the server:** it does not verify the token.
