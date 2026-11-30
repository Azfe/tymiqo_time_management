/**
 * Pure stopwatch state machine. All instants are epoch milliseconds and are
 * always passed in by the caller, so every transition is deterministic.
 */

/** A closed pause: from the moment it was paused to the moment it resumed. */
export type Pause = { from: number; to: number }

/**
 * Fields shared by every active session. `categoryId` is the category chosen
 * when the session started (`null` = "Sin categoría"); it belongs to the
 * session, so it is stored and saved with it.
 */
type ActiveSession = {
  startedAt: number
  pauses: Pause[]
  categoryId: string | null
}

export type StopwatchState =
  | { status: 'idle' }
  | ({ status: 'running' } & ActiveSession)
  | ({ status: 'paused'; pausedAt: number } & ActiveSession)
  /** Finished but not saved yet (saving in progress or failed). */
  | ({ status: 'stopped'; endedAt: number } & ActiveSession)

export type StopwatchEvent =
  /** A missing `categoryId` means "Sin categoría". */
  | { type: 'start'; at: number; categoryId?: string | null }
  | { type: 'pause'; at: number }
  | { type: 'resume'; at: number }
  | { type: 'stop'; at: number }
  /** The session's category no longer exists: keep the session without it. */
  | { type: 'clearCategory' }
  | { type: 'reset' }

export const IDLE_STOPWATCH: StopwatchState = { status: 'idle' }

function lastActiveInstant(startedAt: number, pauses: Pause[]): number {
  const lastPause = pauses.at(-1)
  return lastPause ? Math.max(startedAt, lastPause.to) : startedAt
}

/**
 * Applies an event to the stopwatch. Events that do not make sense in the
 * current state (e.g. pausing an idle stopwatch) return the same state.
 * Instants earlier than the last recorded one (clock changes) are clamped so
 * pauses never overlap and the end is never before the start.
 */
export function stopwatchReducer(
  state: StopwatchState,
  event: StopwatchEvent,
): StopwatchState {
  if (event.type === 'reset') {
    return state.status === 'idle' ? state : IDLE_STOPWATCH
  }
  if (event.type === 'clearCategory') {
    return state.status === 'idle' || state.categoryId === null
      ? state
      : { ...state, categoryId: null }
  }

  switch (state.status) {
    case 'idle':
      return event.type === 'start'
        ? {
            status: 'running',
            startedAt: event.at,
            pauses: [],
            categoryId: event.categoryId ?? null,
          }
        : state
    case 'running': {
      const at = Math.max(
        event.at,
        lastActiveInstant(state.startedAt, state.pauses),
      )
      if (event.type === 'pause') {
        return { ...state, status: 'paused', pausedAt: at }
      }
      if (event.type === 'stop') {
        return {
          status: 'stopped',
          startedAt: state.startedAt,
          pauses: state.pauses,
          categoryId: state.categoryId,
          endedAt: at,
        }
      }
      return state
    }
    case 'paused': {
      if (event.type === 'resume') {
        const to = Math.max(event.at, state.pausedAt)
        return {
          status: 'running',
          startedAt: state.startedAt,
          pauses: [...state.pauses, { from: state.pausedAt, to }],
          categoryId: state.categoryId,
        }
      }
      if (event.type === 'stop') {
        // The active time ended when it was paused: the trailing pause is
        // not part of the session.
        return {
          status: 'stopped',
          startedAt: state.startedAt,
          pauses: state.pauses,
          categoryId: state.categoryId,
          endedAt: state.pausedAt,
        }
      }
      return state
    }
    case 'stopped':
      return state
  }
}

function totalPausedMs(pauses: Pause[]): number {
  return pauses.reduce((total, { from, to }) => total + (to - from), 0)
}

/**
 * Active seconds of the stopwatch at `now`: end − start − pauses, rounded
 * down. Only a running stopwatch depends on `now`; a `now` earlier than the
 * last start or resume counts as that instant, so the result never goes
 * backwards or below zero.
 */
export function getElapsedSeconds(state: StopwatchState, now: Date): number {
  if (state.status === 'idle') return 0

  const end =
    state.status === 'running'
      ? Math.max(
          now.getTime(),
          lastActiveInstant(state.startedAt, state.pauses),
        )
      : state.status === 'paused'
        ? state.pausedAt
        : state.endedAt

  const activeMs = end - state.startedAt - totalPausedMs(state.pauses)
  return Math.max(0, Math.floor(activeMs / 1000))
}

export type StoppedSessionTimes = {
  startedAt: string
  endedAt: string
  durationSeconds: number
}

/** Start, end (ISO 8601) and active duration of a stopped stopwatch. */
export function getStoppedSessionTimes(
  state: StopwatchState,
): StoppedSessionTimes | null {
  if (state.status !== 'stopped') return null
  return {
    startedAt: new Date(state.startedAt).toISOString(),
    endedAt: new Date(state.endedAt).toISOString(),
    durationSeconds: getElapsedSeconds(state, new Date(state.endedAt)),
  }
}
