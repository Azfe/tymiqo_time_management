import { z } from 'zod'
import type { PomodoroState } from '@/lib/time/pomodoro'
import { MIN_SESSION_SECONDS } from '@/lib/time/session'
import type { Pause } from '@/lib/time/stopwatch'

/**
 * Zod schema of the Pomodoro branch of `tymiqo:timer`:
 *
 *   { "version": 1, "mode": "pomodoro", "pomodoro": <PomodoroState> }
 *
 * Shapes are checked here; `isPomodoroConsistent` checks the relations
 * between instants that a schema cannot express.
 */

const instantSchema = z.number().int().positive()

const pausesSchema = z.array(
  z.object({ from: instantSchema, to: instantSchema }),
)

const minutesSchema = z.number().int().positive()

const durationsSchema = z.object({
  focusMinutes: minutesSchema,
  shortBreakMinutes: minutesSchema,
  longBreakMinutes: minutesSchema,
  longBreakInterval: minutesSchema,
})

const timingShape = {
  startedAt: instantSchema,
  endsAt: instantSchema,
  pauses: pausesSchema,
}

const blockSchema = z.discriminatedUnion('phase', [
  z.object({ phase: z.literal('focus'), sessionId: z.uuid(), ...timingShape }),
  z.object({ phase: z.literal('shortBreak'), ...timingShape }),
  z.object({ phase: z.literal('longBreak'), ...timingShape }),
])

const pendingSchema = z.array(
  z.object({
    id: z.uuid(),
    startedAt: instantSchema,
    endedAt: instantSchema,
    durationSeconds: z.number().int().min(MIN_SESSION_SECONDS),
    // A malformed category id becomes "Sin categoría" instead of losing the
    // whole stored Pomodoro and its focus time.
    categoryId: z.uuid().nullable().catch(null),
  }),
)

const cycleShape = {
  // A malformed category id becomes "Sin categoría" instead of losing the cycle.
  categoryId: z.uuid().nullable().catch(null),
  durations: durationsSchema,
  completedFocusBlocks: z.number().int().nonnegative(),
  pending: pendingSchema,
}

export const pomodoroStateSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('idle'), pending: pendingSchema }),
  z.object({ status: z.literal('waiting'), ...cycleShape }),
  z.object({ status: z.literal('running'), ...cycleShape, block: blockSchema }),
  z.object({
    status: z.literal('paused'),
    ...cycleShape,
    block: blockSchema,
    pausedAt: instantSchema,
  }),
])

/** Pauses ordered, not overlapping, and not before the block's start. */
function lastPauseEnd(startedAt: number, pauses: Pause[]): number | null {
  let cursor = startedAt
  for (const { from, to } of pauses) {
    if (from < cursor || to < from) return null
    cursor = to
  }
  return cursor
}

/** Relations between instants that the schema cannot check. */
export function isPomodoroConsistent(state: PomodoroState): boolean {
  const pendingOk = state.pending.every(
    ({ startedAt, endedAt, durationSeconds }) =>
      endedAt > startedAt && durationSeconds * 1000 <= endedAt - startedAt,
  )
  if (!pendingOk) return false
  if (state.status === 'idle' || state.status === 'waiting') return true

  const { block } = state
  const cursor = lastPauseEnd(block.startedAt, block.pauses)
  if (cursor === null || block.endsAt <= cursor) return false
  if (state.status === 'paused') {
    return state.pausedAt >= cursor && state.pausedAt <= block.endsAt
  }
  return true
}
