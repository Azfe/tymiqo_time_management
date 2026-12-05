/**
 * Colour theme options (RF-23). The choice is stored per browser by
 * next-themes in `localStorage` under `THEME_STORAGE_KEY`.
 */
export const THEME_OPTIONS = ['system', 'light', 'dark'] as const

export type ThemeOption = (typeof THEME_OPTIONS)[number]

export const DEFAULT_THEME: ThemeOption = 'system'

export const THEME_STORAGE_KEY = 'tymiqo:theme'

/** Maps a stored or reported theme to a known option; anything else is the default. */
export function toThemeOption(value: string | null | undefined): ThemeOption {
  return THEME_OPTIONS.find((option) => option === value) ?? DEFAULT_THEME
}
