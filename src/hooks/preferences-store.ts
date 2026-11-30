import {
  PREFERENCES_STORAGE_KEY,
  parseStoredPreferences,
  serializePreferences,
  type Preferences,
} from '@/lib/preferences'

/**
 * External store for `useSyncExternalStore` backed by `tymiqo:prefs`. The
 * `storage` event keeps every tab in sync. If the storage cannot be used,
 * preferences live in memory for this tab.
 */

const listeners = new Set<() => void>()
let memoryValue: string | null = null
let memoryOnly = false
let cachedRaw: string | null | undefined
let cachedPreferences: Preferences | undefined

function readRaw(): string | null {
  if (memoryOnly) return memoryValue
  try {
    return window.localStorage.getItem(PREFERENCES_STORAGE_KEY)
  } catch {
    memoryOnly = true
    return memoryValue
  }
}

function writeRaw(value: string): void {
  memoryValue = value
  if (memoryOnly) return
  try {
    window.localStorage.setItem(PREFERENCES_STORAGE_KEY, value)
  } catch {
    memoryOnly = true
  }
}

/** Client snapshot. The same object is returned until the stored value changes. */
export function getPreferencesSnapshot(): Preferences {
  const raw = readRaw()
  if (cachedPreferences === undefined || raw !== cachedRaw) {
    cachedRaw = raw
    cachedPreferences = parseStoredPreferences(raw)
  }
  return cachedPreferences
}

/** Server and hydration snapshot: storage has not been read yet. */
export function getServerPreferencesSnapshot(): null {
  return null
}

export function subscribePreferences(listener: () => void): () => void {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === PREFERENCES_STORAGE_KEY || event.key === null) listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function updatePreferences(changes: Partial<Preferences>): void {
  writeRaw(serializePreferences({ ...getPreferencesSnapshot(), ...changes }))
  listeners.forEach((listener) => listener())
}
