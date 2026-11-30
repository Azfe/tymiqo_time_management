import { shouldDiscardSession } from '@/lib/time/session'
import type { Pause } from '@/lib/time/stopwatch'

/**
 * Pure Pomodoro state machine (ADR-0012). All instants are epoch
 * milliseconds passed in by the caller, so every transition is
 * deterministic.
 *
 *   idle ─start─► focus ─(endsAt)─► shortBreak | longBreak ─(endsAt)─► waiting
 *                   ▲                                                    │
 *                   └──────────────────────start─────────────────────────┘
 *
 * A finished focus block becomes a pending session (to be saved by the
 * caller) and its break starts at the block's `endsAt`. When a break ends
 * the Pomodoro waits: the next focus only starts on a user action. Breaks
 * are never saved (business rule 4).
 */

/** Pomodoro durations, as in the user's settings (RF-10, RF-11). */
export type PomodoroDurations = {
  focusMinutes: number
  shortBreakMinutes: number
  longBreakMinutes: number
  /** A long break follows every `longBreakInterval` completed focus blocks. */
  longBreakInterval: number
}

export type PomodoroPhase = 'focus' | 'shortBreak' | 'longBreak'

type BlockTiming = {
  startedAt: number
  /** Target end. Every closed pause moves it forward by its length. */
  endsAt: number
  pauses: Pause[]
}

export type PomodoroBlock =
  /** `sessionId` is the id the block is saved with (idempotent saves). */
  | ({ phase: 'focus'; sessionId: string } & BlockTiming)
  | ({ phase: 'shortBreak' | 'longBreak' } & BlockTiming)

/** A focus block that ended and has not been saved yet. */
export type PendingFocusSession = {
  id: string
  startedAt: number
  endedAt: number
  durationSeconds: number
  categoryId: string | null
}

type Cycle = {
  /** Category of every focus block of the cycle (`null` = "Sin categoría"). */
  categoryId: string | null
  /** Durations captured when the current (or last) focus block started. */
  durations: PomodoroDurations
  /** Focus blocks completed since the cycle started or the last long break. */
  completedFocusBlocks: number
  pending: PendingFocusSession[]
}

export type PomodoroState =
  | { status: 'idle'; pending: PendingFocusSession[] }
  /** The break ended: waiting for the user to start the next focus. */
  | ({ status: 'waiting' } & Cycle)
  | ({ status: 'running'; block: PomodoroBlock } & Cycle)
  | ({ status: 'paused'; block: PomodoroBlock; pausedAt: number } & Cycle)

export type PomodoroEvent =
  /**
   * Starts a focus block, from idle (new cycle with `categoryId`) or from
   * waiting (same cycle and category). `durations` are the current
   * settings: they apply to this block and its break.
   */
  | {
      type: 'start'
      at: number
      sessionId: string
      durations: PomodoroDurations
      categoryId?: string | null
    }
  | { type: 'pause'; at: number }
  | { type: 'resume'; at: number }
  /** Processes every block that ended up to `at` (e.g. in the background). */
  | { type: 'tick'; at: number }
  /** Ends the current break: the Pomodoro waits for the next focus. */
  | { type: 'skipBreak'; at: number }
  /**
   * Ends the cycle. A focus block in progress becomes a pending session
   * with the focus time actually done, unless it is shorter than 1 minute.
   */
  | { type: 'stop'; at: number }
  | { type: 'sessionSaved'; id: string }
  /** The pending session's category no longer exists: save it without it. */
  | { type: 'clearSessionCategory'; id: string }
  | { type: 'discardPending' }

export const IDLE_POMODORO: PomodoroState = { status: 'idle', pending: [] }

const MINUTE_MS = 60_000

type ActiveState = Extract<PomodoroState, { status: 'running' | 'paused' }>

function totalPausedMs(pauses: Pause[]): number {
  return pauses.reduce((total, { from, to }) => total + (to - from), 0)
}

function lastActiveInstant(block: BlockTiming): number {
  const lastPause = block.pauses.at(-1)
  return lastPause ? Math.max(block.startedAt, lastPause.to) : block.startedAt
}

function focusBlock(
  startedAt: number,
  durations: PomodoroDurations,
  sessionId: string,
): PomodoroBlock {
  const endsAt = startedAt + durations.focusMinutes * MINUTE_MS
  return { phase: 'focus', sessionId, startedAt, endsAt, pauses: [] }
}

function breakBlock(
  phase: 'shortBreak' | 'longBreak',
  startedAt: number,
  minutes: number,
): PomodoroBlock {
  const endsAt = startedAt + minutes * MINUTE_MS
  return { phase, startedAt, endsAt, pauses: [] }
}

function cycleOf(state: Exclude<PomodoroState, { status: 'idle' }>): Cycle {
  return {
    categoryId: state.categoryId,
    durations: state.durations,
    completedFocusBlocks: state.completedFocusBlocks,
    pending: state.pending,
  }
}

/** Focus block ended at `endedAt` → pending session (if long enough). */
function withFocusSession(
  cycle: Cycle,
  block: Extract<PomodoroBlock, { phase: 'focus' }>,
  endedAt: number,
): PendingFocusSession[] {
  const activeMs = endedAt - block.startedAt - totalPausedMs(block.pauses)
  const durationSeconds = Math.max(0, Math.floor(activeMs / 1000))
  if (shouldDiscardSession(durationSeconds)) return cycle.pending
  if (cycle.pending.some(({ id }) => id === block.sessionId)) {
    return cycle.pending
  }
  return [
    ...cycle.pending,
    {
      id: block.sessionId,
      startedAt: block.startedAt,
      endedAt,
      durationSeconds,
      categoryId: cycle.categoryId,
    },
  ]
}

/** The running block reached its `endsAt`: move to the next phase. */
function completeBlock(state: ActiveState): PomodoroState {
  const { block } = state
  const cycle = cycleOf(state)

  if (block.phase === 'focus') {
    const completedFocusBlocks = cycle.completedFocusBlocks + 1
    const isLong = completedFocusBlocks >= cycle.durations.longBreakInterval
    const phase = isLong ? 'longBreak' : 'shortBreak'
    const minutes = isLong
      ? cycle.durations.longBreakMinutes
      : cycle.durations.shortBreakMinutes
    return {
      ...cycle,
      status: 'running',
      completedFocusBlocks,
      pending: withFocusSession(cycle, block, block.endsAt),
      block: breakBlock(phase, block.endsAt, minutes),
    }
  }
  return endBreak(cycle, block)
}

function endBreak(cycle: Cycle, block: PomodoroBlock): PomodoroState {
  return {
    ...cycle,
    status: 'waiting',
    // The cycle counter restarts after a long break.
    completedFocusBlocks:
      block.phase === 'longBreak' ? 0 : cycle.completedFocusBlocks,
  }
}

/**
 * Processes every running block whose `endsAt` is at or before `at`, using
 * its `endsAt` (not `at`) as the real end. A paused block never ends.
 */
function catchUp(state: PomodoroState, at: number): PomodoroState {
  let current = state
  while (current.status === 'running' && current.block.endsAt <= at) {
    current = completeBlock(current)
  }
  return current
}

function applyTimeEvent(
  state: PomodoroState,
  event: Extract<PomodoroEvent, { at: number }>,
): PomodoroState {
  switch (state.status) {
    case 'idle':
      return event.type === 'start'
        ? {
            status: 'running',
            categoryId: event.categoryId ?? null,
            durations: event.durations,
            completedFocusBlocks: 0,
            pending: state.pending,
            block: focusBlock(event.at, event.durations, event.sessionId),
          }
        : state
    case 'waiting':
      if (event.type === 'start') {
        return {
          ...cycleOf(state),
          status: 'running',
          durations: event.durations,
          block: focusBlock(event.at, event.durations, event.sessionId),
        }
      }
      return event.type === 'stop'
        ? { status: 'idle', pending: state.pending }
        : state
    case 'running': {
      const at = Math.max(event.at, lastActiveInstant(state.block))
      switch (event.type) {
        case 'pause':
          return { ...state, status: 'paused', pausedAt: at }
        case 'skipBreak':
          return state.block.phase === 'focus'
            ? state
            : endBreak(cycleOf(state), state.block)
        case 'stop':
          return stopCycle(state, at)
        default:
          return state
      }
    }
    case 'paused': {
      switch (event.type) {
        case 'resume': {
          const to = Math.max(event.at, state.pausedAt)
          const pause = { from: state.pausedAt, to }
          return {
            ...cycleOf(state),
            status: 'running',
            block: {
              ...state.block,
              endsAt: state.block.endsAt + (to - state.pausedAt),
              pauses: [...state.block.pauses, pause],
            },
          }
        }
        case 'skipBreak':
          return state.block.phase === 'focus'
            ? state
            : endBreak(cycleOf(state), state.block)
        case 'stop':
          // The active time ended when it was paused.
          return stopCycle(state, state.pausedAt)
        default:
          return state
      }
    }
  }
}

function stopCycle(state: ActiveState, endedAt: number): PomodoroState {
  const pending =
    state.block.phase === 'focus'
      ? withFocusSession(cycleOf(state), state.block, endedAt)
      : state.pending
  return { status: 'idle', pending }
}

function updatePending(
  state: PomodoroState,
  update: (pending: PendingFocusSession[]) => PendingFocusSession[],
): PomodoroState {
  const pending = update(state.pending)
  return pending === state.pending ? state : { ...state, pending }
}

/**
 * Applies an event to the Pomodoro. Every timed event first processes the
 * blocks that ended before it. Events that do not make sense in the current
 * state return the same state. Instants earlier than the last recorded one
 * (clock changes) are clamped, so a block never ends before it started.
 */
export function pomodoroReducer(
  state: PomodoroState,
  event: PomodoroEvent,
): PomodoroState {
  switch (event.type) {
    case 'sessionSaved':
      return updatePending(state, (pending) =>
        pending.some(({ id }) => id === event.id)
          ? pending.filter(({ id }) => id !== event.id)
          : pending,
      )
    case 'clearSessionCategory':
      return updatePending(state, (pending) =>
        pending.some(({ id, categoryId }) => id === event.id && categoryId)
          ? pending.map((session) =>
              session.id === event.id
                ? { ...session, categoryId: null }
                : session,
            )
          : pending,
      )
    case 'discardPending':
      return updatePending(state, (pending) =>
        pending.length === 0 ? pending : [],
      )
    default:
      return applyTimeEvent(catchUp(state, event.at), event)
  }
}

/** True when a block ended and a `tick` would change the state. */
export function needsCatchUp(state: PomodoroState, now: number): boolean {
  return state.status === 'running' && state.block.endsAt <= now
}

/**
 * Whole seconds left in the current block, rounded up (a fresh 25-minute
 * block shows 25:00). `null` when no block is in progress. A `now` before
 * the last start or resume counts as that instant.
 */
export function getRemainingSeconds(
  state: PomodoroState,
  now: number,
): number | null {
  if (state.status === 'running') {
    const at = Math.max(now, lastActiveInstant(state.block))
    return Math.max(0, Math.ceil((state.block.endsAt - at) / 1000))
  }
  if (state.status === 'paused') {
    return Math.max(0, Math.ceil((state.block.endsAt - state.pausedAt) / 1000))
  }
  return null
}

/**
 * Active seconds of the focus block in progress at `at` (what stopping now
 * would save), or `null` if no focus block is in progress at `at`.
 */
export function getFocusSecondsAt(
  state: PomodoroState,
  at: number,
): number | null {
  const current = catchUp(state, at)
  if (current.status !== 'running' && current.status !== 'paused') return null
  if (current.block.phase !== 'focus') return null
  const end =
    current.status === 'paused'
      ? current.pausedAt
      : Math.max(at, lastActiveInstant(current.block))
  const activeMs =
    end - current.block.startedAt - totalPausedMs(current.block.pauses)
  return Math.max(0, Math.floor(activeMs / 1000))
}

/** Where the Pomodoro is: a block phase, waiting for focus, or idle. */
export type PomodoroStage = PomodoroPhase | 'waiting' | 'idle'

export function getPomodoroStage(state: PomodoroState): PomodoroStage {
  if (state.status === 'running' || state.status === 'paused') {
    return state.block.phase
  }
  return state.status
}

/** A Pomodoro owns the timer while a cycle runs or sessions are unsaved. */
export function isPomodoroActive(state: PomodoroState): boolean {
  return state.status !== 'idle' || state.pending.length > 0
}

/**
 * Position in the cycle for "Bloque {current} de {total}": the focus block
 * in progress, the one that just finished during its break, or the next
 * one while idle or waiting. `durations` are used when idle.
 */
export function getCycleProgress(
  state: PomodoroState,
  durations: PomodoroDurations,
): { current: number; total: number } {
  if (state.status === 'idle') {
    return { current: 1, total: durations.longBreakInterval }
  }
  const total = state.durations.longBreakInterval
  const isBreak =
    (state.status === 'running' || state.status === 'paused') &&
    state.block.phase !== 'focus'
  const current = isBreak
    ? state.completedFocusBlocks
    : state.completedFocusBlocks + 1
  return { current: Math.min(Math.max(current, 1), total), total }
}
