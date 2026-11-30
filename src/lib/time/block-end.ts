import {
  pomodoroReducer,
  type PomodoroPhase,
  type PomodoroState,
} from '@/lib/time/pomodoro'

/**
 * Block ends for the RF-12 notices (sound and browser notification). Pure:
 * `now` is always passed in.
 */

type BreakPhase = Exclude<PomodoroPhase, 'focus'>

/** The last block that a catch-up at `now` would end, and what follows it. */
export type BlockEnd = {
  /** Phase of the block that ended. */
  phase: PomodoroPhase
  /** Instant the block ended (its `endsAt`), in epoch ms. */
  endedAt: number
  /** Break that started at `endedAt`, or `null` when the Pomodoro waits. */
  nextBreak: { phase: BreakPhase; minutes: number } | null
}

/**
 * How old a block end can be and still get a sound or notification. Larger
 * than one minute because browsers may run timers in background tabs only
 * once per minute; a block that ended long ago (processed on reload) gets
 * no stale notice.
 */
export const BLOCK_END_NOTICE_MAX_AGE_MS = 90_000

const MINUTE_MS = 60_000

/**
 * The last block that ends when the Pomodoro catches up at `now`, or `null`
 * if no block ends. Several blocks may end at once (e.g. focus and break
 * while the tab slept): only the last one is reported.
 */
export function getLastBlockEnd(
  state: PomodoroState,
  now: number,
): BlockEnd | null {
  let current = state
  let ended: { phase: PomodoroPhase; endedAt: number } | null = null
  while (current.status === 'running' && current.block.endsAt <= now) {
    ended = { phase: current.block.phase, endedAt: current.block.endsAt }
    current = pomodoroReducer(current, { type: 'tick', at: ended.endedAt })
  }
  if (!ended) return null

  const nextBreak =
    current.status === 'running' && current.block.phase !== 'focus'
      ? {
          phase: current.block.phase,
          minutes: Math.round(
            (current.block.endsAt - current.block.startedAt) / MINUTE_MS,
          ),
        }
      : null
  return { ...ended, nextBreak }
}

/** True when a block that ended at `endedAt` is recent enough to notify. */
export function isRecentBlockEnd(
  endedAt: number,
  now: number,
  maxAgeMs: number = BLOCK_END_NOTICE_MAX_AGE_MS,
): boolean {
  const age = now - endedAt
  return age >= 0 && age <= maxAgeMs
}
