import { useSyncExternalStore } from 'react'
import {
  getPreferencesSnapshot,
  getServerPreferencesSnapshot,
  subscribePreferences,
  updatePreferences,
} from '@/hooks/preferences-store'
import { getBlockEndMessage } from '@/lib/notices/block-end-message'
import {
  getNotificationPermission,
  getServerNotificationPermission,
  requestNotificationPermission,
  showBlockEndNotification,
  subscribeNotificationPermission,
  type NotificationPermissionState,
} from '@/lib/notices/browser-notification'
import { playChime, unlockChime } from '@/lib/notices/chime'
import { isRecentBlockEnd, type BlockEnd } from '@/lib/time/block-end'

export type BlockNotices = {
  /** Chime on or off; `null` until `localStorage` has been read. */
  sound: boolean | null
  setSound: (sound: boolean) => void
  /** `null` until mounted (the server cannot know it). */
  permission: NotificationPermissionState | null
  /** Asks for notification permission. Call from a click only. */
  requestPermission: () => void
  /** Lets the chime play later. Call from a click (start, resume…). */
  unlockSound: () => void
  /** Pass to `usePomodoro`'s `onPhaseEnd`. */
  notify: (blockEnd: BlockEnd) => void
}

function notify(blockEnd: BlockEnd): void {
  if (!isRecentBlockEnd(blockEnd.endedAt, Date.now())) return
  if (getPreferencesSnapshot().sound) playChime()
  // A visible tab already shows the change and announces it (aria-live).
  if (document.visibilityState === 'hidden') {
    showBlockEndNotification(getBlockEndMessage(blockEnd))
  }
}

function setSound(sound: boolean): void {
  updatePreferences({ sound })
  if (sound) {
    // The switch is a user gesture: unlock and let the user hear it.
    unlockChime()
    playChime()
  }
}

function requestPermission(): void {
  void requestNotificationPermission()
}

/**
 * Notices when a Pomodoro block ends (RF-12): a short chime (per-browser
 * preference, on by default) and, while the tab is hidden, a browser
 * notification if the user allowed it.
 */
export function useBlockNotices(): BlockNotices {
  const preferences = useSyncExternalStore(
    subscribePreferences,
    getPreferencesSnapshot,
    getServerPreferencesSnapshot,
  )
  const permission = useSyncExternalStore(
    subscribeNotificationPermission,
    getNotificationPermission,
    getServerNotificationPermission,
  )

  return {
    sound: preferences?.sound ?? null,
    setSound,
    permission,
    requestPermission,
    unlockSound: unlockChime,
    notify,
  }
}
