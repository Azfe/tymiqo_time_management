import { useSyncExternalStore } from 'react'
import {
  getServerTimerSnapshot,
  getTimerSnapshot,
  subscribeTimer,
} from '@/hooks/timer-store'
import { isTimerActive } from '@/lib/time/timer-storage'

export type TimerMode = 'free' | 'pomodoro'

export type ActiveTimer = {
  /** False until `localStorage` has been read. */
  ready: boolean
  /** Mode of the timer that owns the single active session, if any. */
  activeMode: TimerMode | null
}

/** Which timer (stopwatch or Pomodoro) is active in this browser. */
export function useActiveTimer(): ActiveTimer {
  const timer = useSyncExternalStore(
    subscribeTimer,
    getTimerSnapshot,
    getServerTimerSnapshot,
  )
  if (!timer) return { ready: false, activeMode: null }
  return { ready: true, activeMode: isTimerActive(timer) ? timer.mode : null }
}
