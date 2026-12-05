'use client'

import type { ReactNode } from 'react'
import { ThemeProvider as NextThemesProvider } from 'next-themes'
import { DEFAULT_THEME, THEME_STORAGE_KEY } from '@/lib/theme'

// next-themes renders an inline script that sets the theme class before the
// first paint. React warns about <script> tags rendered on the client, so the
// script is executable only in the server HTML and inert (`text/plain`) on
// the client, as in the Next.js "Preventing flash before hydration" guide.
// The script already has `suppressHydrationWarning` for the type mismatch.
const SCRIPT_PROPS = {
  type: typeof window === 'undefined' ? 'text/javascript' : 'text/plain',
}

/** Light, dark or system theme as a class on <html> (RF-23). */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme={DEFAULT_THEME}
      enableSystem
      disableTransitionOnChange
      storageKey={THEME_STORAGE_KEY}
      scriptProps={SCRIPT_PROPS}
    >
      {children}
    </NextThemesProvider>
  )
}
