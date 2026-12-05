# ADR-0020: Light and dark theme with next-themes, stored per browser

- **Status:** Accepted
- **Date:** 2026-12-05

## Context

RF-23 lets the user choose "Sistema", "Claro" or "Oscuro" in Settings. The choice must survive a reload, "Sistema" must follow the OS setting live, and the page must never flash the wrong theme or log hydration warnings. The root layout is prerendered (Cache Components), so the server cannot know the theme when it renders the HTML.

## Decision

- Use `next-themes` (already a dependency of the shadcn `sonner` wrapper) with `attribute="class"`, `defaultTheme="system"`, `enableSystem` and `disableTransitionOnChange`. The `.dark` class on `<html>` switches the CSS variables in `globals.css`; the light `:root` values are unchanged.
- The choice is stored per browser in `localStorage` (`tymiqo:theme`), like the timer and the sound preference. No database or schema change.
- next-themes' inline script sets the class before the first paint. `<html>` has `suppressHydrationWarning`, and the script gets `type="text/plain"` on the client (executable only in the server HTML) to avoid React's warning about `<script>` tags rendered on the client, as in the Next.js "Preventing flash before hydration" guide.
- The Settings picker renders no checked option until hydration (`useSyncExternalStore`), because the stored theme is unknown on the server.
- Text in the primary blue uses a `--primary-text` token (`#2f6fe0` in light, `#7aa7ff` in dark) so links and labels keep AA contrast on dark cards.

## Consequences

- No flash and no extra request: the theme is applied while the HTML is parsed.
- The theme does not follow the user across devices or browsers.
- Toasts follow the theme (the `Toaster` is no longer forced to `light`).

## Alternatives considered

- **A `theme` column in `user_settings`:** needs a migration, and the theme must be known before the session is read; reading it in the root layout would make every route dynamic and still flash on public pages.
- **A cookie read on the server:** reading `cookies()` in the root layout opts the whole app out of static prerendering.
- **A hand-written inline script:** next-themes already handles the system preference, live OS changes and cross-tab sync.
