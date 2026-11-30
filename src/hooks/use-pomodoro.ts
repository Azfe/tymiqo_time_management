import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from 'react'
import { toast } from 'sonner'
import { saveSession, type SavedSession } from '@/actions/sessions'
import type { ActionResult } from '@/actions/result'
import {
  dispatchPomodoro,
  getServerTimerSnapshot,
  getTimerSnapshot,
  selectPomodoro,
  subscribeTimer,
} from '@/hooks/timer-store'
import { useNow } from '@/hooks/use-now'
import { resolveCategoryId } from '@/lib/categories'
import { getLastBlockEnd, type BlockEnd } from '@/lib/time/block-end'
import {
  IDLE_POMODORO,
  getCycleProgress,
  getFocusSecondsAt,
  getPomodoroStage,
  getRemainingSeconds,
  needsCatchUp,
  type PendingFocusSession,
  type PomodoroDurations,
  type PomodoroState,
} from '@/lib/time/pomodoro'
import { getFocusMinutes, shouldDiscardSession } from '@/lib/time/session'
import type { SaveSessionInput } from '@/lib/validation/sessions'

const SHORT_SESSION_MESSAGE = 'Sesiones de menos de 1 minuto no se guardan'
const OFFLINE_MESSAGE =
  'No hemos podido guardar la sesión. Revisa tu conexión; tu tiempo sigue aquí.'
const SAVE_FAILED_ANNOUNCEMENT =
  'No hemos podido guardar la sesión. Puedes reintentarlo.'
const WITHOUT_CATEGORY_HINT = 'Reintenta para guardarla sin categoría.'

/** What the `aria-live` region says when the Pomodoro changes stage. */
function stageAnnouncement(state: PomodoroState): string | null {
  if (state.status === 'paused') return 'Pomodoro en pausa'
  switch (getPomodoroStage(state)) {
    case 'focus':
      return 'Foco en marcha'
    case 'shortBreak':
      return 'Descanso corto'
    case 'longBreak':
      return 'Descanso largo'
    case 'waiting':
      return 'Listo para el siguiente foco'
    case 'idle':
      return null
  }
}

/** Changes whenever the stage, the pause status or the block changes. */
function stageKey(state: PomodoroState | null): string | null {
  if (!state) return null
  const block =
    state.status === 'running' || state.status === 'paused'
      ? state.block.startedAt
      : ''
  return `${state.status}:${getPomodoroStage(state)}:${block}`
}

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

type PomodoroOptions = {
  /**
   * Called in the tab that processes the end of a block on its own (on a
   * tick or when the tab becomes visible), not on user actions, with the
   * last block that ended. Hook point for the RF-12 sound and notification;
   * `endedAt` lets the caller skip stale ends (e.g. processed on reload).
   */
  onPhaseEnd?: (blockEnd: BlockEnd) => void
}

export type Pomodoro = {
  /** `null` until `localStorage` has been read (render a skeleton). */
  state: PomodoroState | null
  /** Seconds left in the block, or the next focus length when none runs. */
  remainingSeconds: number
  progress: { current: number; total: number }
  /** Category of the cycle, or the choice for the next one while idle. */
  categoryId: string | null
  selectCategory: (categoryId: string | null) => void
  isSaving: boolean
  /** Last stage change or save result, for one `aria-live` region. */
  announcement: string
  start: () => void
  pause: () => void
  resume: () => void
  skipBreak: () => void
  stop: () => void
  retrySave: () => void
  discardPending: () => void
}

/**
 * Pomodoro (RF-10, RF-13). The state lives in `tymiqo:timer` and changes
 * only through `pomodoroReducer`; this hook handles the side effects:
 * catching up with blocks that ended (on every tick and when the tab
 * becomes visible), saving finished focus blocks automatically, toasts and
 * announcements. `durations` are the user's current settings, captured by
 * each focus block when it starts.
 */
export function usePomodoro(
  categories: ReadonlyArray<{ id: string }>,
  durations: PomodoroDurations,
  { onPhaseEnd }: PomodoroOptions = {},
): Pomodoro {
  const timer = useSyncExternalStore(
    subscribeTimer,
    getTimerSnapshot,
    getServerTimerSnapshot,
  )
  const state = timer ? selectPomodoro(timer) : null
  const now = useNow(state?.status === 'running')
  const [isSaving, startTransition] = useTransition()
  const [announcement, setAnnouncement] = useState('')
  const inFlightRef = useRef(new Set<string>())
  const attemptedRef = useRef(new Set<string>())

  const [idleCategoryId, setIdleCategoryId] = useState<string | null>(null)
  const cycleCategoryId =
    state && state.status !== 'idle' ? state.categoryId : undefined
  if (cycleCategoryId !== undefined && cycleCategoryId !== idleCategoryId) {
    setIdleCategoryId(cycleCategoryId)
  }
  const categoryId = resolveCategoryId(
    cycleCategoryId === undefined ? idleCategoryId : cycleCategoryId,
    categories,
  )

  // Announce stage changes, but not the state restored on load.
  const key = stageKey(state)
  const [seenKey, setSeenKey] = useState(key)
  if (key !== seenKey) {
    setSeenKey(key)
    const message = seenKey !== null && state ? stageAnnouncement(state) : null
    if (message) setAnnouncement(message)
  }

  // Blocks that ended (also while the tab was in the background) are
  // processed at their own `endsAt`, never at the current time. The stored
  // state is read right before the tick, so when another tab already
  // processed the end there is nothing to report here.
  const reportBlockEnd = useEffectEvent((blockEnd: BlockEnd) => {
    onPhaseEnd?.(blockEnd)
  })
  useEffect(() => {
    if (!state || !needsCatchUp(state, now)) return
    const blockEnd = getLastBlockEnd(selectPomodoro(getTimerSnapshot()), now)
    dispatchPomodoro({ type: 'tick', at: now })
    if (blockEnd) reportBlockEnd(blockEnd)
  }, [state, now])

  function save(sessions: PendingFocusSession[]) {
    const toSave = sessions.filter(({ id }) => !inFlightRef.current.has(id))
    if (toSave.length === 0) return
    toSave.forEach(({ id }) => inFlightRef.current.add(id))

    startTransition(async () => {
      await Promise.all(toSave.map(saveOne))
    })
  }

  async function saveOne(session: PendingFocusSession) {
    const result = await trySaveSession({
      id: session.id,
      startedAt: new Date(session.startedAt).toISOString(),
      endedAt: new Date(session.endedAt).toISOString(),
      durationSeconds: session.durationSeconds,
      mode: 'pomodoro',
      categoryId: resolveCategoryId(session.categoryId, categories),
      note: null,
    })
    inFlightRef.current.delete(session.id)

    if (!result.ok) {
      // The session stays pending in the stored state: no time is lost.
      const categoryGone = Boolean(result.fieldErrors?.categoryId)
      if (categoryGone) {
        dispatchPomodoro({ type: 'clearSessionCategory', id: session.id })
      }
      toast.error(result.error, {
        id: 'pomodoro-save-error',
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

    dispatchPomodoro({ type: 'sessionSaved', id: session.id })
    const message = `Sesión guardada · ${getFocusMinutes(result.data.durationSeconds)} min de foco`
    toast.success(message)
    setAnnouncement(message)
  }

  // Finished focus blocks are saved automatically, once per tab (also the
  // ones restored on load). Later attempts come from "Reintentar"; the id
  // makes repeated saves (two tabs, double retry) harmless.
  const savePending = useEffectEvent((sessions: PendingFocusSession[]) => {
    const fresh = sessions.filter(({ id }) => !attemptedRef.current.has(id))
    if (fresh.length === 0) return
    fresh.forEach(({ id }) => attemptedRef.current.add(id))
    save(fresh)
  })
  const pending = state?.pending
  useEffect(() => {
    if (pending) savePending(pending)
  }, [pending])

  function retrySave() {
    save(selectPomodoro(getTimerSnapshot()).pending)
  }

  function selectCategory(nextCategoryId: string | null) {
    if (selectPomodoro(getTimerSnapshot()).status === 'idle') {
      setIdleCategoryId(nextCategoryId)
    }
  }

  function start() {
    dispatchPomodoro({
      type: 'start',
      at: Date.now(),
      sessionId: crypto.randomUUID(),
      durations,
      categoryId,
    })
  }

  function pause() {
    dispatchPomodoro({ type: 'pause', at: Date.now() })
  }

  function resume() {
    dispatchPomodoro({ type: 'resume', at: Date.now() })
  }

  function skipBreak() {
    dispatchPomodoro({ type: 'skipBreak', at: Date.now() })
  }

  function stop() {
    const at = Date.now()
    const focusSeconds = getFocusSecondsAt(
      selectPomodoro(getTimerSnapshot()),
      at,
    )
    dispatchPomodoro({ type: 'stop', at })
    const message =
      focusSeconds !== null && shouldDiscardSession(focusSeconds)
        ? SHORT_SESSION_MESSAGE
        : 'Pomodoro detenido'
    if (message === SHORT_SESSION_MESSAGE) toast.info(message)
    setAnnouncement(message)
  }

  function discardPending() {
    dispatchPomodoro({ type: 'discardPending' })
    setAnnouncement('Sesiones descartadas')
  }

  return {
    state,
    remainingSeconds:
      getRemainingSeconds(state ?? IDLE_POMODORO, now) ??
      durations.focusMinutes * 60,
    progress: getCycleProgress(state ?? IDLE_POMODORO, durations),
    categoryId,
    selectCategory,
    isSaving,
    announcement,
    start,
    pause,
    resume,
    skipBreak,
    stop,
    retrySave,
    discardPending,
  }
}
