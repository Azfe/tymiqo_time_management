import { z } from 'zod'
import {
  IDLE_STOPWATCH,
  capDraftNote,
  type StopwatchState,
} from '@/lib/time/stopwatch'

/**
 * The active timer is persisted in one `localStorage` key (ADR-0006):
 *
 *   { "version": 1, "mode": "free", "stopwatch": <StopwatchState> }
 *
 * The stopwatch includes the session's `categoryId` and draft `note`
 * (optional when reading, so states stored by earlier versions of the app
 * still parse).
 *
 * `mode` says which timer owns the single active session. The Pomodoro
 * (E4) adds `{ "version": 1, "mode": "pomodoro", "pomodoro": … }` without
 * changing the stopwatch shape. An idle timer is not stored at all.
 */
export const TIMER_STORAGE_KEY = 'tymiqo:timer'
export const TIMER_STORAGE_VERSION = 1

const instantSchema = z.number().int().positive()

const pausesSchema = z.array(
  z.object({ from: instantSchema, to: instantSchema }),
)

/**
 * States stored before categories existed have no `categoryId`: they are
 * sessions without a category. A malformed id also becomes `null`, so a bad
 * category never throws away the session's time.
 */
const categoryIdSchema = z.uuid().nullable().default(null).catch(null)

/**
 * States stored before notes existed have no `note`: an empty note. A value
 * that is not text also becomes empty, and an oversized one is capped.
 */
const noteSchema = z.string().transform(capDraftNote).default('').catch('')

const stopwatchSchema = z.discriminatedUnion('status', [
  z.object({
    status: z.literal('running'),
    startedAt: instantSchema,
    pauses: pausesSchema,
    categoryId: categoryIdSchema,
    note: noteSchema,
  }),
  z.object({
    status: z.literal('paused'),
    startedAt: instantSchema,
    pauses: pausesSchema,
    categoryId: categoryIdSchema,
    note: noteSchema,
    pausedAt: instantSchema,
  }),
  z.object({
    status: z.literal('stopped'),
    startedAt: instantSchema,
    pauses: pausesSchema,
    categoryId: categoryIdSchema,
    note: noteSchema,
    endedAt: instantSchema,
  }),
])

const storedTimerSchema = z.object({
  version: z.literal(TIMER_STORAGE_VERSION),
  mode: z.literal('free'),
  stopwatch: stopwatchSchema,
})

type ActiveStopwatch = z.infer<typeof stopwatchSchema>

function lastInstant(state: ActiveStopwatch): number | null {
  if (state.status === 'paused') return state.pausedAt
  if (state.status === 'stopped') return state.endedAt
  return null
}

/** Pauses must be ordered, not overlap and stay between start and end. */
function isConsistent(state: ActiveStopwatch): boolean {
  let cursor = state.startedAt
  for (const { from, to } of state.pauses) {
    if (from < cursor || to < from) return false
    cursor = to
  }
  const end = lastInstant(state)
  return end === null || end >= cursor
}

/**
 * Reads the stored timer. Anything missing, malformed, inconsistent, of
 * another version or of another mode is treated as an idle stopwatch.
 */
export function parseStoredTimer(raw: string | null): StopwatchState {
  if (raw === null) return IDLE_STOPWATCH

  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch {
    return IDLE_STOPWATCH
  }

  const result = storedTimerSchema.safeParse(json)
  if (!result.success || !isConsistent(result.data.stopwatch)) {
    return IDLE_STOPWATCH
  }
  return result.data.stopwatch
}

/** Value to store for a state, or `null` when the key should be removed. */
export function serializeTimer(state: StopwatchState): string | null {
  if (state.status === 'idle') return null
  return JSON.stringify({
    version: TIMER_STORAGE_VERSION,
    mode: 'free',
    stopwatch: state,
  })
}
