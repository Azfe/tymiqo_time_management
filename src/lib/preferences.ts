import { z } from 'zod'

/**
 * Per-browser preferences, stored in their own `localStorage` key (not in
 * the database, not in `tymiqo:timer`):
 *
 *   { "version": 1, "sound": true }
 */
export const PREFERENCES_STORAGE_KEY = 'tymiqo:prefs'
export const PREFERENCES_STORAGE_VERSION = 1

export type Preferences = {
  /** Chime when a Pomodoro block ends (RF-12). */
  sound: boolean
}

export const DEFAULT_PREFERENCES: Preferences = { sound: true }

const storedPreferencesSchema = z.object({
  version: z.literal(PREFERENCES_STORAGE_VERSION),
  // A missing or malformed value falls back to its default.
  sound: z.boolean().catch(DEFAULT_PREFERENCES.sound),
})

/** Parses the stored value; anything unreadable gives the defaults. */
export function parseStoredPreferences(raw: string | null): Preferences {
  if (raw === null) return DEFAULT_PREFERENCES
  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch {
    return DEFAULT_PREFERENCES
  }
  const result = storedPreferencesSchema.safeParse(json)
  return result.success ? { sound: result.data.sound } : DEFAULT_PREFERENCES
}

export function serializePreferences(preferences: Preferences): string {
  return JSON.stringify({
    version: PREFERENCES_STORAGE_VERSION,
    sound: preferences.sound,
  })
}
