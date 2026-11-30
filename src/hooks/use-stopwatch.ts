import { useRef, useState, useSyncExternalStore, useTransition } from 'react'
import { toast } from 'sonner'
import { saveSession, type SavedSession } from '@/actions/sessions'
import type { ActionResult } from '@/actions/result'
import {
  dispatchTimer,
  getServerTimerSnapshot,
  getTimerSnapshot,
  subscribeTimer,
} from '@/hooks/timer-store'
import { useNow } from '@/hooks/use-now'
import { getFocusMinutes, shouldDiscardSession } from '@/lib/time/session'
import {
  getElapsedSeconds,
  getStoppedSessionTimes,
  type StopwatchState,
} from '@/lib/time/stopwatch'
import type { SaveSessionInput } from '@/lib/validation/sessions'

const SHORT_SESSION_MESSAGE = 'Sesiones de menos de 1 minuto no se guardan'
const OFFLINE_MESSAGE =
  'No hemos podido guardar la sesión. Revisa tu conexión; tu tiempo sigue aquí.'
const SAVE_FAILED_ANNOUNCEMENT =
  'No hemos podido guardar la sesión. Puedes reintentarlo.'

async function trySaveSession(
  input: SaveSessionInput,
): Promise<ActionResult<SavedSession>> {
  try {
    return await saveSession(input)
  } catch {
    // The request itself failed (offline, server unreachable).
    return { ok: false, error: OFFLINE_MESSAGE }
  }
}

export type Stopwatch = {
  /** `null` until `localStorage` has been read (render a skeleton). */
  state: StopwatchState | null
  elapsedSeconds: number
  isSaving: boolean
  /** Last state change or save result, for one `aria-live` region. */
  announcement: string
  start: () => void
  pause: () => void
  resume: () => void
  stop: () => void
  retrySave: () => void
  discard: () => void
}

/**
 * Free stopwatch (RF-06, RF-07, RF-09). The state lives in `tymiqo:timer`;
 * this hook only handles side effects (storage, saving, toasts) and derives
 * the displayed time from timestamps with `getElapsedSeconds`.
 */
export function useStopwatch(): Stopwatch {
  const state = useSyncExternalStore(
    subscribeTimer,
    getTimerSnapshot,
    getServerTimerSnapshot,
  )
  const now = useNow(state?.status === 'running')
  const [isSaving, startTransition] = useTransition()
  const [announcement, setAnnouncement] = useState('')
  const savingRef = useRef(false)

  const elapsedSeconds = state ? getElapsedSeconds(state, new Date(now)) : 0

  function save(stopped: StopwatchState) {
    const times = getStoppedSessionTimes(stopped)
    if (stopped.status !== 'stopped' || !times || savingRef.current) return
    savingRef.current = true

    startTransition(async () => {
      const result = await trySaveSession({
        ...times,
        mode: 'free',
        categoryId: null,
      })
      savingRef.current = false

      if (!result.ok) {
        // The stopped session stays stored, so no time is lost.
        toast.error(result.error, {
          action: { label: 'Reintentar', onClick: retrySave },
        })
        setAnnouncement(SAVE_FAILED_ANNOUNCEMENT)
        return
      }

      // Another tab may have started a new session meanwhile: only clear
      // the one that was saved.
      const current = getTimerSnapshot()
      if (
        current.status === 'stopped' &&
        current.startedAt === stopped.startedAt
      ) {
        dispatchTimer({ type: 'reset' })
      }
      const message = `Sesión guardada · ${getFocusMinutes(result.data.durationSeconds)} min de foco`
      toast.success(message)
      setAnnouncement(message)
    })
  }

  function retrySave() {
    save(getTimerSnapshot())
  }

  function start() {
    dispatchTimer({ type: 'start', at: Date.now() })
    setAnnouncement('Cronómetro en marcha')
  }

  function pause() {
    dispatchTimer({ type: 'pause', at: Date.now() })
    setAnnouncement('Cronómetro en pausa')
  }

  function resume() {
    dispatchTimer({ type: 'resume', at: Date.now() })
    setAnnouncement('Cronómetro en marcha')
  }

  function stop() {
    const stopped = dispatchTimer({ type: 'stop', at: Date.now() })
    if (stopped.status !== 'stopped') return

    const seconds = getElapsedSeconds(stopped, new Date(stopped.endedAt))
    if (shouldDiscardSession(seconds)) {
      dispatchTimer({ type: 'reset' })
      toast.info(SHORT_SESSION_MESSAGE)
      setAnnouncement(SHORT_SESSION_MESSAGE)
      return
    }
    save(stopped)
  }

  function discard() {
    dispatchTimer({ type: 'reset' })
    setAnnouncement('Sesión descartada')
  }

  return {
    state,
    elapsedSeconds,
    isSaving,
    announcement,
    start,
    pause,
    resume,
    stop,
    retrySave,
    discard,
  }
}
