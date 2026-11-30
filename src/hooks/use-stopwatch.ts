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
import { resolveCategoryId } from '@/lib/categories'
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
const WITHOUT_CATEGORY_HINT = 'Reintenta para guardarla sin categoría.'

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
  /**
   * Category shown in the select: the active session's one, or the choice
   * for the next session while idle. Always one of `categories` or `null`.
   */
  categoryId: string | null
  /** Chooses the category of the next session (ignored unless idle). */
  selectCategory: (categoryId: string | null) => void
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
 * Free stopwatch (RF-05, RF-06, RF-07, RF-09). The state lives in
 * `tymiqo:timer`; this hook only handles side effects (storage, saving,
 * toasts) and derives the displayed time from timestamps with
 * `getElapsedSeconds`. `categories` are the user's current categories: a
 * category that is not among them is shown and saved as "Sin categoría".
 */
export function useStopwatch(
  categories: ReadonlyArray<{ id: string }>,
): Stopwatch {
  const state = useSyncExternalStore(
    subscribeTimer,
    getTimerSnapshot,
    getServerTimerSnapshot,
  )
  const now = useNow(state?.status === 'running')
  const [isSaving, startTransition] = useTransition()
  const [announcement, setAnnouncement] = useState('')
  const savingRef = useRef(false)

  // The choice for the next session lives in memory: an idle timer is not
  // stored (ADR-0006). Once a session starts, its category is stored with
  // it; the idle choice follows it, so after saving (or after restoring a
  // session on reload) the next session keeps the same category.
  const [idleCategoryId, setIdleCategoryId] = useState<string | null>(null)
  const sessionCategoryId =
    state && state.status !== 'idle' ? state.categoryId : undefined
  if (sessionCategoryId !== undefined && sessionCategoryId !== idleCategoryId) {
    setIdleCategoryId(sessionCategoryId)
  }
  const categoryId = resolveCategoryId(
    sessionCategoryId === undefined ? idleCategoryId : sessionCategoryId,
    categories,
  )

  const elapsedSeconds = state ? getElapsedSeconds(state, new Date(now)) : 0

  function save(stopped: StopwatchState) {
    const times = getStoppedSessionTimes(stopped)
    if (stopped.status !== 'stopped' || !times || savingRef.current) return
    savingRef.current = true

    startTransition(async () => {
      const result = await trySaveSession({
        ...times,
        mode: 'free',
        categoryId: resolveCategoryId(stopped.categoryId, categories),
      })
      savingRef.current = false
      // Another tab may have started a new session meanwhile: only change
      // the one that was being saved.
      const current = getTimerSnapshot()
      const isStillStored =
        current.status === 'stopped' && current.startedAt === stopped.startedAt

      if (!result.ok) {
        // The stopped session stays stored, so no time is lost.
        const categoryGone = Boolean(result.fieldErrors?.categoryId)
        if (categoryGone && isStillStored) {
          dispatchTimer({ type: 'clearCategory' })
        }
        toast.error(result.error, {
          description: categoryGone ? WITHOUT_CATEGORY_HINT : undefined,
          action: { label: 'Reintentar', onClick: retrySave },
        })
        setAnnouncement(
          categoryGone
            ? `${result.error}. ${WITHOUT_CATEGORY_HINT}`
            : SAVE_FAILED_ANNOUNCEMENT,
        )
        return
      }

      if (isStillStored) dispatchTimer({ type: 'reset' })
      const message = `Sesión guardada · ${getFocusMinutes(result.data.durationSeconds)} min de foco`
      toast.success(message)
      setAnnouncement(message)
    })
  }

  function retrySave() {
    save(getTimerSnapshot())
  }

  function selectCategory(nextCategoryId: string | null) {
    if (getTimerSnapshot().status === 'idle') setIdleCategoryId(nextCategoryId)
  }

  function start() {
    dispatchTimer({ type: 'start', at: Date.now(), categoryId })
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
    categoryId,
    selectCategory,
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
