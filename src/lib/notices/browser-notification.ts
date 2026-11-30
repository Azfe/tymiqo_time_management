import type { BlockEndMessage } from '@/lib/notices/block-end-message'

/**
 * Browser notifications for Pomodoro block ends (RF-12). Browser only.
 * Permission is only requested from a user gesture, never on load.
 */

export type NotificationPermissionState = NotificationPermission | 'unsupported'

/** One tag: a new notice replaces the previous one. */
const TAG = 'tymiqo-pomodoro'

const listeners = new Set<() => void>()

function isSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window
}

export function getNotificationPermission(): NotificationPermissionState {
  return isSupported() ? Notification.permission : 'unsupported'
}

/** Server and hydration snapshot: the permission is not known yet. */
export function getServerNotificationPermission(): null {
  return null
}

/**
 * Notifies when the permission may have changed: after a request, or when
 * the user comes back to the tab (it can be changed in the browser's
 * settings).
 */
export function subscribeNotificationPermission(
  listener: () => void,
): () => void {
  listeners.add(listener)
  window.addEventListener('focus', listener)
  document.addEventListener('visibilitychange', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('focus', listener)
    document.removeEventListener('visibilitychange', listener)
  }
}

/** Call from a user gesture. Failures leave the permission as it was. */
export async function requestNotificationPermission(): Promise<void> {
  if (!isSupported()) return
  try {
    await Notification.requestPermission()
  } catch {
    // Old browsers or a blocked prompt: nothing to do.
  }
  listeners.forEach((listener) => listener())
}

/**
 * Shows a notification if the user allowed it. Clicking it brings the
 * tab back and closes it.
 */
export function showBlockEndNotification({ title, body }: BlockEndMessage) {
  if (getNotificationPermission() !== 'granted') return
  try {
    const notification = new Notification(title, {
      body,
      tag: TAG,
      icon: '/favicon.ico',
    })
    notification.onclick = () => {
      window.focus()
      notification.close()
    }
  } catch {
    // Some mobile browsers only allow notifications from a service worker.
  }
}
