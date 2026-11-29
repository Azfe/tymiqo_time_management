# ADR-0018: Route protection in `proxy.ts` plus a layout check

- **Status:** Accepted
- **Date:** 2026-11-28

## Context

Next.js 16 replaces `middleware.ts` with `src/proxy.ts`. Private routes must redirect to `/login` (RF-03), and the server must rely on a verified user, not on an unverified cookie.

## Decision

- `src/proxy.ts` refreshes the Supabase session and redirects: private routes (`PRIVATE_ROUTES`) go to `/login` without a user, and `/`, `/login` and `/signup` go to `/dashboard` with one.
- The `(app)` layout checks the user again with `getCurrentUser()` as a second barrier. Because `next.config.ts` enables `cacheComponents`, cookies cannot be read at the top of the layout outside `<Suspense>`: the navigation shell renders immediately, and the page content (`{children}`) and the account email render inside `<Suspense>` boundaries behind an async `RequireUser` component that calls `getCurrentUser()` and redirects to `/login` when there is no user. `getCurrentUser()` is wrapped in React `cache`, so one `getClaims()` call is made per request.
- Server code reads the user with `supabase.auth.getClaims()`, which verifies the JWT, and never with `getSession()`.

## Consequences

- Defence in depth: the proxy, the layout and RLS each block access on their own.
- Every new private route must be added to `PRIVATE_ROUTES`.
- If only the layout barrier fires (the proxy let the request through), the redirect happens during streaming on the client instead of as an HTTP 307. In practice the proxy redirects first.
- Private data must never be read outside `src/lib/data/` (which checks the user and relies on RLS), so nothing private can end up in the prerendered static shell.

## Alternatives considered

- **Proxy only:** a single point of failure.
- **`getSession()` on the server:** it does not verify the token.
