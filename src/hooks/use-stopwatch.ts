import { useRef, useState, useSyncExternalStore, useTransition } from 'react'
import { toast } from 'sonner'
import { saveSession, type SavedSession } from '@/actions/sessions'
import type { ActionResult } from '@/actions/result'
import {
  dispatchStopwatch,
  getServerTimerSnapshot,
  getTimerSnapshot,
  selectStopwatch,
  subscribeTimer,
} from '@/hooks/timer-store'
import { useNow } from '@/hooks/use-now'
import { resolveCategoryId } from '@/lib/categories'
import { getFocusMinutes, shouldDiscardSession } from '@/lib/time/session'
import {
  capDraftNote,
  getElapsedSeconds,
  getStoppedSessionTimes,
  type StopwatchState,
} from '@/lib/time/stopwatch'
import {
  sessionNoteSchema,
  type SaveSessionInput,
} from '@/lib/validation/sessions'

const SHORT_SESSION_MESSAGE = 'Sesiones de menos de 1 minuto no se guardan'
const OFFLINE_MESSAGE =
  'No hemos podido guardar la sesión. Revisa tu conexión; tu tiempo sigue aquí.'
const SAVE_FAILED_ANNOUNCEMENT =
  'No hemos podido guardar la sesión. Puedes reintentarlo.'
const WITHOUT_CATEGORY_HINT = 'Reintenta para guardarla sin categoría.'
const INVALID_NOTE_ANNOUNCEMENT = 'Revisa la nota para poder guardar la sesión.'

/** First validation message of a draft note, if it cannot be saved. */
function getNoteError(note: string): string | undefined {
  return sessionNoteSchema.safeParse(note).error?.issues[0]?.message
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

function getStopwatch(): StopwatchState {
  return selectStopwatch(getTimerSnapshot())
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
  /**
   * Draft note: the active session's one, or the one for the next session
   * while idle (kept in memory until it starts).
   */
  note: string
  /** Why the note cannot be saved (client or server validation). */
  noteError: string | undefined
  /** Edits the note at any moment until the session is saved. */
  setNote: (note: string) => void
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

type StopwatchOptions = {
  /** Called when a save is blocked by an invalid note (e.g. to focus it). */
  onInvalidNote?: () => void
}

/**
 * Free stopwatch (RF-05 – RF-09). The state lives in
 * `tymiqo:timer`; this hook only handles side effects (storage, saving,
 * toasts) and derives the displayed time from timestamps with
 * `getElapsedSeconds`. `categories` are the user's current categories: a
 * category that is not among them is shown and saved as "Sin categoría".
 * The note is stored with the session and validated with the same schema
 * as `saveSession` before saving.
 */
export function useStopwatch(
  categories: ReadonlyArray<{ id: string }>,
  { onInvalidNote }: StopwatchOptions = {},
): Stopwatch {
  const timer = useSyncExternalStore(
    subscribeTimer,
    getTimerSnapshot,
    getServerTimerSnapshot,
  )
  const state = timer ? selectStopwatch(timer) : null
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

  const [idleNote, setIdleNote] = useState('')
  const [serverNoteError, setServerNoteError] = useState<string>()
  const note = state && state.status !== 'idle' ? state.note : idleNote
  const noteError = getNoteError(note) ?? serverNoteError

  const elapsedSeconds = state ? getElapsedSeconds(state, new Date(now)) : 0

  function blockInvalidNote() {
    setAnnouncement(INVALID_NOTE_ANNOUNCEMENT)
    onInvalidNote?.()
  }

  function save(stopped: StopwatchState) {
    const times = getStoppedSessionTimes(stopped)
    if (stopped.status !== 'stopped' || !times || savingRef.current) return
    // The note's error is already shown next to the field; the session
    // stays stored until the note is fixed.
    const parsedNote = sessionNoteSchema.safeParse(stopped.note)
    if (!parsedNote.success) {
      blockInvalidNote()
      return
    }
    savingRef.current = true

    startTransition(async () => {
      const result = await trySaveSession({
        ...times,
        mode: 'free',
        categoryId: resolveCategoryId(stopped.categoryId, categories),
        note: parsedNote.data,
      })
      savingRef.current = false
      // Another tab may have started a new session meanwhile: only change
      // the one that was being saved.
      const current = getStopwatch()
      const isStillStored =
        current.status === 'stopped' && current.startedAt === stopped.startedAt

      if (!result.ok) {
        // The stopped session stays stored, so no time is lost.
        const noteMessage = result.fieldErrors?.note
        if (noteMessage) {
          setServerNoteError(noteMessage)
          blockInvalidNote()
          return
        }
        const categoryGone = Boolean(result.fieldErrors?.categoryId)
        if (categoryGone && isStillStored) {
          dispatchStopwatch({ type: 'clearCategory' })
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

      if (isStillStored) dispatchStopwatch({ type: 'reset' })
      setServerNoteError(undefined)
      const message = `Sesión guardada · ${getFocusMinutes(result.data.durationSeconds)} min de foco`
      toast.success(message)
      setAnnouncement(message)
    })
  }

  function retrySave() {
    save(getStopwatch())
  }

  function selectCategory(nextCategoryId: string | null) {
    if (getStopwatch().status === 'idle') setIdleCategoryId(nextCategoryId)
  }

  function setNote(nextNote: string) {
    setServerNoteError(undefined)
    if (getStopwatch().status === 'idle') {
      setIdleNote(capDraftNote(nextNote))
    } else {
      dispatchStopwatch({ type: 'setNote', note: nextNote })
    }
  }

  function start() {
    dispatchStopwatch({
      type: 'start',
      at: Date.now(),
      categoryId,
      note: idleNote,
    })
    // The note now belongs to the session; the next one starts empty.
    setIdleNote('')
    setAnnouncement('Cronómetro en marcha')
  }

  function pause() {
    dispatchStopwatch({ type: 'pause', at: Date.now() })
    setAnnouncement('Cronómetro en pausa')
  }

  function resume() {
    dispatchStopwatch({ type: 'resume', at: Date.now() })
    setAnnouncement('Cronómetro en marcha')
  }

  function stop() {
    const stopped = dispatchStopwatch({ type: 'stop', at: Date.now() })
    if (stopped.status !== 'stopped') return

    const seconds = getElapsedSeconds(stopped, new Date(stopped.endedAt))
    if (shouldDiscardSession(seconds)) {
      dispatchStopwatch({ type: 'reset' })
      setServerNoteError(undefined)
      toast.info(SHORT_SESSION_MESSAGE)
      setAnnouncement(SHORT_SESSION_MESSAGE)
      return
    }
    save(stopped)
  }

  function discard() {
    dispatchStopwatch({ type: 'reset' })
    setServerNoteError(undefined)
    setAnnouncement('Sesión descartada')
  }

  return {
    state,
    elapsedSeconds,
    categoryId,
    selectCategory,
    note,
    noteError,
    setNote,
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
