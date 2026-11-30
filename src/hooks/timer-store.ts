import {
  stopwatchReducer,
  type StopwatchEvent,
  type StopwatchState,
} from '@/lib/time/stopwatch'
import {
  TIMER_STORAGE_KEY,
  parseStoredTimer,
  serializeTimer,
} from '@/lib/time/timer-storage'

/**
 * External store for `useSyncExternalStore` backed by the `tymiqo:timer`
 * key (ADR-0006). `localStorage` is the source of truth, so the `storage`
 * event keeps every tab of the browser on the same single session. If the
 * storage cannot be used (private mode, quota, blocked), the timer keeps
 * working in memory for this tab.
 */

const listeners = new Set<() => void>()
let memoryValue: string | null = null
let memoryOnly = false
let cachedRaw: string | null | undefined
let cachedState: StopwatchState | undefined

function readRaw(): string | null {
  if (memoryOnly) return memoryValue
  try {
    return window.localStorage.getItem(TIMER_STORAGE_KEY)
  } catch {
    memoryOnly = true
    return memoryValue
  }
}

function writeRaw(value: string | null): void {
  memoryValue = value
  if (memoryOnly) return
  try {
    if (value === null) window.localStorage.removeItem(TIMER_STORAGE_KEY)
    else window.localStorage.setItem(TIMER_STORAGE_KEY, value)
  } catch {
    memoryOnly = true
  }
}

function notify(): void {
  listeners.forEach((listener) => listener())
}

/** Client snapshot. The same object is returned until the stored value changes. */
export function getTimerSnapshot(): StopwatchState {
  const raw = readRaw()
  if (cachedState === undefined || raw !== cachedRaw) {
    cachedRaw = raw
    cachedState = parseStoredTimer(raw)
  }
  return cachedState
}

/** Server and hydration snapshot: storage has not been read yet. */
export function getServerTimerSnapshot(): null {
  return null
}

export function subscribeTimer(listener: () => void): () => void {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    // `key` is null when another tab clears the whole storage.
    if (event.key === TIMER_STORAGE_KEY || event.key === null) listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

/** Applies an event to the stored timer and returns the new state. */
export function dispatchTimer(event: StopwatchEvent): StopwatchState {
  const current = getTimerSnapshot()
  const next = stopwatchReducer(current, event)
  if (next !== current) {
    writeRaw(serializeTimer(next))
    notify()
  }
  return getTimerSnapshot()
}
