import { describe, expect, it } from 'vitest'
import {
  IDLE_STOPWATCH,
  MAX_DRAFT_NOTE_LENGTH,
  type StopwatchState,
} from '@/lib/time/stopwatch'
import {
  IDLE_TIMER,
  TIMER_STORAGE_KEY,
  TIMER_STORAGE_VERSION,
  isTimerActive,
  parseStoredTimer,
  serializeTimer,
  type TimerState,
} from '@/lib/time/timer-storage'

const T0 = Date.UTC(2026, 10, 30, 9, 0, 0)
const MINUTE = 60_000
const CATEGORY = '6f1c2b0e-8d4a-4c3b-9e2f-1a2b3c4d5e6f'

const running: StopwatchState = {
  status: 'running',
  startedAt: T0,
  pauses: [{ from: T0 + 5 * MINUTE, to: T0 + 7 * MINUTE }],
  categoryId: CATEGORY,
  note: 'Repaso del tema 3',
}
const paused: StopwatchState = {
  status: 'paused',
  startedAt: T0,
  pauses: [],
  categoryId: null,
  note: '',
  pausedAt: T0 + 10 * MINUTE,
}
const stopped: StopwatchState = {
  status: 'stopped',
  startedAt: T0,
  pauses: [{ from: T0 + MINUTE, to: T0 + 2 * MINUTE }],
  categoryId: CATEGORY,
  note: '',
  endedAt: T0 + 30 * MINUTE,
}

function free(stopwatch: StopwatchState): TimerState {
  return { mode: 'free', stopwatch }
}

/** The stored stopwatch, or the whole timer if it is not a stopwatch. */
function readStopwatch(raw: string | null): StopwatchState | TimerState {
  const timer = parseStoredTimer(raw)
  return timer.mode === 'free' ? timer.stopwatch : timer
}

function stored(stopwatch: unknown, extra: Record<string, unknown> = {}) {
  return JSON.stringify({ version: 1, mode: 'free', stopwatch, ...extra })
}

describe('timer storage constants', () => {
  it('uses one versioned key', () => {
    expect(TIMER_STORAGE_KEY).toBe('tymiqo:timer')
    expect(TIMER_STORAGE_VERSION).toBe(1)
  })
})

describe('serializeTimer', () => {
  it('removes the key for an idle timer', () => {
    expect(serializeTimer(IDLE_TIMER)).toBeNull()
    expect(serializeTimer(free(IDLE_STOPWATCH))).toBeNull()
  })

  it('stores the version, the mode and the stopwatch', () => {
    expect(JSON.parse(serializeTimer(free(running)) ?? '')).toEqual({
      version: 1,
      mode: 'free',
      stopwatch: running,
    })
  })
})

describe('parseStoredTimer', () => {
  it('returns a stored stopwatch in free mode', () => {
    expect(parseStoredTimer(stored(running))).toEqual(free(running))
    expect(parseStoredTimer(null)).toEqual(IDLE_TIMER)
  })

  it.each([
    ['running', running],
    ['paused', paused],
    ['stopped', stopped],
  ])('round-trips a %s stopwatch', (_name, state) => {
    expect(readStopwatch(serializeTimer(free(state)))).toEqual(state)
  })

  it('treats a missing value as idle', () => {
    expect(readStopwatch(null)).toEqual(IDLE_STOPWATCH)
  })

  it.each([
    ['empty string', ''],
    ['invalid JSON', '{"version":1,'],
    ['a number', '42'],
    ['null', 'null'],
    ['an array', '[]'],
  ])('treats %s as idle', (_name, raw) => {
    expect(readStopwatch(raw)).toEqual(IDLE_STOPWATCH)
  })

  it('treats another version as idle', () => {
    expect(readStopwatch(stored(running, { version: 2 }))).toEqual(
      IDLE_STOPWATCH,
    )
    expect(
      readStopwatch(JSON.stringify({ startedAt: T0, pauses: [] })),
    ).toEqual(IDLE_STOPWATCH)
  })

  it('treats another mode as idle', () => {
    expect(readStopwatch(stored(running, { mode: 'pomodoro' }))).toEqual(
      IDLE_STOPWATCH,
    )
  })

  it.each([
    ['an unknown status', { ...running, status: 'ticking' }],
    ['a stored idle state', { status: 'idle' }],
    ['a text start', { ...running, startedAt: '2026-11-30T09:00:00Z' }],
    ['a negative start', { ...running, startedAt: -1 }],
    ['a fractional start', { ...running, startedAt: T0 + 0.5 }],
    ['missing pauses', { status: 'running', startedAt: T0 }],
    ['a paused state without pausedAt', { ...running, status: 'paused' }],
    ['a stopped state without endedAt', { ...running, status: 'stopped' }],
  ])('treats %s as idle', (_name, stopwatch) => {
    expect(readStopwatch(stored(stopwatch))).toEqual(IDLE_STOPWATCH)
  })

  it.each([
    [
      'a pause before the start',
      { ...running, pauses: [{ from: T0 - MINUTE, to: T0 }] },
    ],
    [
      'a pause that ends before it begins',
      { ...running, pauses: [{ from: T0 + 2 * MINUTE, to: T0 + MINUTE }] },
    ],
    [
      'overlapping pauses',
      {
        ...running,
        pauses: [
          { from: T0 + MINUTE, to: T0 + 3 * MINUTE },
          { from: T0 + 2 * MINUTE, to: T0 + 4 * MINUTE },
        ],
      },
    ],
    ['an end before the start', { ...stopped, pauses: [], endedAt: T0 - 1 }],
    [
      'an end before the last pause',
      { ...stopped, endedAt: T0 + MINUTE + 30_000 },
    ],
    ['a pausedAt before the start', { ...paused, pausedAt: T0 - 1 }],
  ])('treats %s as idle', (_name, stopwatch) => {
    expect(readStopwatch(stored(stopwatch))).toEqual(IDLE_STOPWATCH)
  })

  it.each([
    ['running', running],
    ['paused', paused],
    ['stopped', stopped],
  ])(
    'reads a %s stopwatch stored without a category as "Sin categoría"',
    (_name, state) => {
      const legacy = Object.fromEntries(
        Object.entries(state).filter(([key]) => key !== 'categoryId'),
      )
      expect(readStopwatch(stored(legacy))).toEqual({
        ...state,
        categoryId: null,
      })
    },
  )

  it('keeps a stored category', () => {
    expect(readStopwatch(stored(stopped))).toEqual(stopped)
  })

  it.each([
    ['a text that is not a uuid', 'study'],
    ['a number', 42],
    ['an empty string', ''],
  ])('keeps the session but drops %s as category', (_name, categoryId) => {
    expect(readStopwatch(stored({ ...running, categoryId }))).toEqual({
      ...running,
      categoryId: null,
    })
  })

  it.each([
    ['running', running],
    ['paused', paused],
    ['stopped', stopped],
  ])(
    'reads a %s stopwatch stored without a note as an empty note',
    (_name, state) => {
      const legacy = Object.fromEntries(
        Object.entries(state).filter(([key]) => key !== 'note'),
      )
      expect(readStopwatch(stored(legacy))).toEqual({ ...state, note: '' })
    },
  )

  it('keeps a stored note, even one longer than 280 characters', () => {
    const note = 'a'.repeat(281)
    expect(readStopwatch(stored({ ...stopped, note }))).toEqual({
      ...stopped,
      note,
    })
  })

  it('caps a huge stored note', () => {
    const note = 'a'.repeat(MAX_DRAFT_NOTE_LENGTH + 1)
    expect(readStopwatch(stored({ ...running, note }))).toEqual({
      ...running,
      note: note.slice(0, MAX_DRAFT_NOTE_LENGTH),
    })
  })

  it.each([
    ['a number', 42],
    ['null', null],
    ['an object', { text: 'Tema 3' }],
  ])('keeps the session but drops %s as note', (_name, note) => {
    expect(readStopwatch(stored({ ...running, note }))).toEqual({
      ...running,
      note: '',
    })
  })

  it('drops unknown fields', () => {
    expect(readStopwatch(stored({ ...running, userId: 'someone' }))).toEqual(
      running,
    )
  })
})

describe('isTimerActive', () => {
  it('is false for an idle stopwatch', () => {
    expect(isTimerActive(IDLE_TIMER)).toBe(false)
  })

  it.each([
    ['running', running],
    ['paused', paused],
    ['stopped', stopped],
  ])('is true for a %s stopwatch', (_name, state) => {
    expect(isTimerActive(free(state))).toBe(true)
  })
})
