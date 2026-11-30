import { useSyncExternalStore } from 'react'

/**
 * How often a running timer re-renders. The ticks never count time: the
 * displayed value is always computed from timestamps.
 */
const TICK_MS = 250

let now = 0

function subscribeTicking(onChange: () => void): () => void {
  const tick = () => {
    now = Date.now()
    onChange()
  }
  // Background tabs throttle intervals: refresh as soon as the tab is back.
  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible') tick()
  }

  tick()
  const interval = window.setInterval(tick, TICK_MS)
  document.addEventListener('visibilitychange', onVisibilityChange)
  return () => {
    window.clearInterval(interval)
    document.removeEventListener('visibilitychange', onVisibilityChange)
  }
}

function subscribeIdle(): () => void {
  return () => {}
}

function getNow(): number {
  return now
}

function getServerNow(): number {
  return 0
}

/**
 * Current time in epoch ms, refreshed every 250 ms and on `visibilitychange`
 * while `active`. When inactive it keeps the last value (nothing to update).
 */
export function useNow(active: boolean): number {
  return useSyncExternalStore(
    active ? subscribeTicking : subscribeIdle,
    getNow,
    getServerNow,
  )
}
