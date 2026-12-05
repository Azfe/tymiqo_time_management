import { useSyncExternalStore } from 'react'

function subscribe(): () => void {
  return () => {}
}

function getSnapshot(): boolean {
  return true
}

/** Server and hydration snapshot: client-only values are not known yet. */
function getServerSnapshot(): boolean {
  return false
}

/**
 * Whether the component has hydrated, so values that only exist in the
 * browser (such as the stored theme) can be rendered without a mismatch.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
