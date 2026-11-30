import {
  IDLE_POMODORO,
  pomodoroReducer,
  type PomodoroEvent,
  type PomodoroState,
} from '@/lib/time/pomodoro'
import {
  IDLE_STOPWATCH,
  stopwatchReducer,
  type StopwatchEvent,
  type StopwatchState,
} from '@/lib/time/stopwatch'
import {
  TIMER_STORAGE_KEY,
  isTimerActive,
  parseStoredTimer,
  serializeTimer,
  type TimerState,
} from '@/lib/time/timer-storage'

/**
 * External store for `useSyncExternalStore` backed by the `tymiqo:timer`
 * key (ADR-0006). `localStorage` is the source of truth, so the `storage`
 * event keeps every tab of the browser on the same single session. If the
 * storage cannot be used (private mode, quota, blocked), the timer keeps
 * working in memory for this tab.
 *
 * The key holds either the stopwatch or the Pomodoro: while one of them is
 * active, events for the other one are ignored (one active session).
 */

const listeners = new Set<() => void>()
let memoryValue: string | null = null
let memoryOnly = false
let cachedRaw: string | null | undefined
let cachedState: TimerState | undefined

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
export function getTimerSnapshot(): TimerState {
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

function write(next: TimerState): void {
  writeRaw(serializeTimer(next))
  notify()
}

/** The stopwatch part of a timer (idle while the Pomodoro owns the key). */
export function selectStopwatch(timer: TimerState): StopwatchState {
  return timer.mode === 'free' ? timer.stopwatch : IDLE_STOPWATCH
}

/** The Pomodoro part of a timer (idle while the stopwatch owns the key). */
export function selectPomodoro(timer: TimerState): PomodoroState {
  return timer.mode === 'pomodoro' ? timer.pomodoro : IDLE_POMODORO
}

/** Applies an event to the stored stopwatch and returns its new state. */
export function dispatchStopwatch(event: StopwatchEvent): StopwatchState {
  const timer = getTimerSnapshot()
  if (timer.mode !== 'free' && isTimerActive(timer)) return IDLE_STOPWATCH
  const current = selectStopwatch(timer)
  const next = stopwatchReducer(current, event)
  if (next !== current) write({ mode: 'free', stopwatch: next })
  return selectStopwatch(getTimerSnapshot())
}

/** Applies an event to the stored Pomodoro and returns its new state. */
export function dispatchPomodoro(event: PomodoroEvent): PomodoroState {
  const timer = getTimerSnapshot()
  if (timer.mode !== 'pomodoro' && isTimerActive(timer)) return IDLE_POMODORO
  const current = selectPomodoro(timer)
  const next = pomodoroReducer(current, event)
  if (next !== current) write({ mode: 'pomodoro', pomodoro: next })
  return selectPomodoro(getTimerSnapshot())
}
