import { describe, expect, it } from 'vitest'
import {
  IDLE_STOPWATCH,
  MAX_DRAFT_NOTE_LENGTH,
  getElapsedSeconds,
  getStoppedSessionTimes,
  stopwatchReducer,
  type StopwatchEvent,
  type StopwatchState,
} from '@/lib/time/stopwatch'

const T0 = Date.UTC(2026, 10, 30, 9, 0, 0)
const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const CATEGORY = '6f1c2b0e-8d4a-4c3b-9e2f-1a2b3c4d5e6f'

function at(offsetMs: number): number {
  return T0 + offsetMs
}

function run(events: StopwatchEvent[]): StopwatchState {
  return events.reduce(stopwatchReducer, IDLE_STOPWATCH)
}

describe('stopwatchReducer', () => {
  it('starts from idle', () => {
    expect(run([{ type: 'start', at: T0 }])).toEqual({
      status: 'running',
      startedAt: T0,
      categoryId: null,
      note: '',
      pauses: [],
    })
  })

  it('pauses and resumes, recording the closed pause', () => {
    const state = run([
      { type: 'start', at: T0 },
      { type: 'pause', at: at(10 * MINUTE) },
      { type: 'resume', at: at(15 * MINUTE) },
    ])
    expect(state).toEqual({
      status: 'running',
      startedAt: T0,
      categoryId: null,
      note: '',
      pauses: [{ from: at(10 * MINUTE), to: at(15 * MINUTE) }],
    })
  })

  it('stops a running stopwatch at the given instant', () => {
    const state = run([
      { type: 'start', at: T0 },
      { type: 'stop', at: at(30 * MINUTE) },
    ])
    expect(state).toEqual({
      status: 'stopped',
      startedAt: T0,
      categoryId: null,
      note: '',
      pauses: [],
      endedAt: at(30 * MINUTE),
    })
  })

  it('ends a session stopped while paused at the moment it was paused', () => {
    const state = run([
      { type: 'start', at: T0 },
      { type: 'pause', at: at(20 * MINUTE) },
      { type: 'stop', at: at(3 * HOUR) },
    ])
    expect(state).toEqual({
      status: 'stopped',
      startedAt: T0,
      categoryId: null,
      note: '',
      pauses: [],
      endedAt: at(20 * MINUTE),
    })
  })

  it.each<[string, StopwatchEvent[], StopwatchEvent]>([
    ['pause an idle stopwatch', [], { type: 'pause', at: T0 }],
    ['stop an idle stopwatch', [], { type: 'stop', at: T0 }],
    ['resume an idle stopwatch', [], { type: 'resume', at: T0 }],
    [
      'start a running stopwatch',
      [{ type: 'start', at: T0 }],
      { type: 'start', at: at(MINUTE) },
    ],
    [
      'resume a running stopwatch',
      [{ type: 'start', at: T0 }],
      { type: 'resume', at: at(MINUTE) },
    ],
    [
      'pause a paused stopwatch',
      [
        { type: 'start', at: T0 },
        { type: 'pause', at: at(MINUTE) },
      ],
      { type: 'pause', at: at(2 * MINUTE) },
    ],
    [
      'start a stopped stopwatch',
      [
        { type: 'start', at: T0 },
        { type: 'stop', at: at(MINUTE) },
      ],
      { type: 'start', at: at(2 * MINUTE) },
    ],
  ])('ignores trying to %s', (_name, history, event) => {
    const state = run(history)
    expect(stopwatchReducer(state, event)).toBe(state)
  })

  it('starts with the chosen category and keeps it until the end', () => {
    const state = run([
      { type: 'start', at: T0, categoryId: CATEGORY },
      { type: 'pause', at: at(10 * MINUTE) },
      { type: 'resume', at: at(15 * MINUTE) },
      { type: 'pause', at: at(20 * MINUTE) },
      { type: 'stop', at: at(30 * MINUTE) },
    ])
    expect(state).toEqual({
      status: 'stopped',
      startedAt: T0,
      categoryId: CATEGORY,
      note: '',
      pauses: [{ from: at(10 * MINUTE), to: at(15 * MINUTE) }],
      endedAt: at(20 * MINUTE),
    })
  })

  it('starts without a category when none is given', () => {
    expect(run([{ type: 'start', at: T0, categoryId: null }])).toEqual(
      run([{ type: 'start', at: T0 }]),
    )
  })

  it.each<[string, StopwatchEvent[]]>([
    ['running', [{ type: 'start', at: T0, categoryId: CATEGORY }]],
    [
      'paused',
      [
        { type: 'start', at: T0, categoryId: CATEGORY },
        { type: 'pause', at: at(MINUTE) },
      ],
    ],
    [
      'stopped',
      [
        { type: 'start', at: T0, categoryId: CATEGORY },
        { type: 'stop', at: at(2 * MINUTE) },
      ],
    ],
  ])('clears the category of a %s session and keeps its time', (_n, events) => {
    const state = run(events)
    expect(stopwatchReducer(state, { type: 'clearCategory' })).toEqual({
      ...state,
      categoryId: null,
    })
  })

  it('starts with the note written before starting', () => {
    expect(run([{ type: 'start', at: T0, note: 'Tema 3' }])).toEqual({
      status: 'running',
      startedAt: T0,
      categoryId: null,
      note: 'Tema 3',
      pauses: [],
    })
  })

  it.each<[string, StopwatchEvent[]]>([
    ['running', [{ type: 'start', at: T0 }]],
    [
      'paused',
      [
        { type: 'start', at: T0 },
        { type: 'pause', at: at(MINUTE) },
      ],
    ],
    [
      'stopped',
      [
        { type: 'start', at: T0 },
        { type: 'stop', at: at(2 * MINUTE) },
      ],
    ],
  ])('edits the note of a %s session and keeps its time', (_n, events) => {
    const state = run(events)
    expect(
      stopwatchReducer(state, { type: 'setNote', note: 'Tema 3' }),
    ).toEqual({ ...state, note: 'Tema 3' })
  })

  it('keeps the note through pauses and until it stops', () => {
    const state = run([
      { type: 'start', at: T0, note: 'Tema' },
      { type: 'setNote', note: 'Tema 3' },
      { type: 'pause', at: at(10 * MINUTE) },
      { type: 'resume', at: at(15 * MINUTE) },
      { type: 'stop', at: at(30 * MINUTE) },
    ])
    expect(state.status === 'stopped' && state.note).toBe('Tema 3')
  })

  it('keeps a note longer than 280 characters so its error can be shown', () => {
    const note = 'a'.repeat(281)
    const state = run([
      { type: 'start', at: T0 },
      { type: 'setNote', note },
    ])
    expect(state.status === 'running' && state.note).toBe(note)
  })

  it('caps a huge note', () => {
    expect(MAX_DRAFT_NOTE_LENGTH).toBeGreaterThan(280)
    const huge = 'a'.repeat(MAX_DRAFT_NOTE_LENGTH + 10)
    const started = run([{ type: 'start', at: T0, note: huge }])
    const edited = stopwatchReducer(started, { type: 'setNote', note: huge })
    for (const state of [started, edited]) {
      expect(state.status === 'running' && state.note.length).toBe(
        MAX_DRAFT_NOTE_LENGTH,
      )
    }
  })

  it('ignores a note for an idle stopwatch or an unchanged note', () => {
    expect(
      stopwatchReducer(IDLE_STOPWATCH, { type: 'setNote', note: 'Tema 3' }),
    ).toBe(IDLE_STOPWATCH)
    const state = run([{ type: 'start', at: T0, note: 'Tema 3' }])
    expect(stopwatchReducer(state, { type: 'setNote', note: 'Tema 3' })).toBe(
      state,
    )
  })

  it('clears the note when reset', () => {
    const state = run([
      { type: 'start', at: T0, note: 'Tema 3' },
      { type: 'reset' },
    ])
    expect(state).toEqual(IDLE_STOPWATCH)
  })

  it('ignores clearing the category when there is none', () => {
    const withoutCategory = run([{ type: 'start', at: T0 }])
    expect(stopwatchReducer(withoutCategory, { type: 'clearCategory' })).toBe(
      withoutCategory,
    )
    expect(stopwatchReducer(IDLE_STOPWATCH, { type: 'clearCategory' })).toBe(
      IDLE_STOPWATCH,
    )
  })

  it('resets any state to idle', () => {
    const stopped = run([
      { type: 'start', at: T0 },
      { type: 'stop', at: at(MINUTE) },
    ])
    expect(stopwatchReducer(stopped, { type: 'reset' })).toEqual(IDLE_STOPWATCH)
    expect(stopwatchReducer(IDLE_STOPWATCH, { type: 'reset' })).toBe(
      IDLE_STOPWATCH,
    )
  })

  it('clamps instants that go back in time (clock changes)', () => {
    const state = run([
      { type: 'start', at: T0 },
      { type: 'pause', at: at(-5 * MINUTE) },
      { type: 'resume', at: at(-10 * MINUTE) },
      { type: 'stop', at: at(-20 * MINUTE) },
    ])
    expect(state).toEqual({
      status: 'stopped',
      startedAt: T0,
      categoryId: null,
      note: '',
      pauses: [{ from: T0, to: T0 }],
      endedAt: T0,
    })
  })
})

describe('getElapsedSeconds', () => {
  it('is 0 when idle', () => {
    expect(getElapsedSeconds(IDLE_STOPWATCH, new Date(T0))).toBe(0)
  })

  it('counts the time since the start while running', () => {
    const state = run([{ type: 'start', at: T0 }])
    expect(getElapsedSeconds(state, new Date(at(90 * SECOND)))).toBe(90)
  })

  it('rounds partial seconds down', () => {
    const state = run([{ type: 'start', at: T0 }])
    expect(getElapsedSeconds(state, new Date(at(59_999)))).toBe(59)
    expect(getElapsedSeconds(state, new Date(at(60_000)))).toBe(60)
  })

  it('excludes several pauses', () => {
    const state = run([
      { type: 'start', at: T0 },
      { type: 'pause', at: at(10 * MINUTE) },
      { type: 'resume', at: at(15 * MINUTE) },
      { type: 'pause', at: at(25 * MINUTE) },
      { type: 'resume', at: at(45 * MINUTE) },
    ])
    // 60 min of wall time − 5 min − 20 min of pauses.
    expect(getElapsedSeconds(state, new Date(at(HOUR)))).toBe(35 * 60)
  })

  it('freezes while paused, whatever `now` is', () => {
    const state = run([
      { type: 'start', at: T0 },
      { type: 'pause', at: at(12 * MINUTE) },
    ])
    expect(getElapsedSeconds(state, new Date(at(12 * MINUTE)))).toBe(12 * 60)
    expect(getElapsedSeconds(state, new Date(at(5 * HOUR)))).toBe(12 * 60)
  })

  it('counts a long background gap while running (throttled tab)', () => {
    const state = run([{ type: 'start', at: T0 }])
    // No ticks for 3 hours: the value comes from timestamps only.
    expect(getElapsedSeconds(state, new Date(at(3 * HOUR + 7 * SECOND)))).toBe(
      3 * 3600 + 7,
    )
  })

  it('resumes correctly after a long paused gap', () => {
    const state = run([
      { type: 'start', at: T0 },
      { type: 'pause', at: at(20 * MINUTE) },
      { type: 'resume', at: at(8 * HOUR) },
    ])
    expect(getElapsedSeconds(state, new Date(at(8 * HOUR + MINUTE)))).toBe(
      21 * 60,
    )
  })

  it('never goes backwards when `now` is older than the last resume', () => {
    const state = run([
      { type: 'start', at: T0 },
      { type: 'pause', at: at(10 * MINUTE) },
      { type: 'resume', at: at(30 * MINUTE) },
    ])
    expect(getElapsedSeconds(state, new Date(at(11 * MINUTE)))).toBe(10 * 60)
  })

  it('is 0 when `now` is before the start', () => {
    const state = run([{ type: 'start', at: T0 }])
    expect(getElapsedSeconds(state, new Date(at(-MINUTE)))).toBe(0)
  })

  it('uses the end instant once stopped', () => {
    const state = run([
      { type: 'start', at: T0 },
      { type: 'pause', at: at(10 * MINUTE) },
      { type: 'resume', at: at(12 * MINUTE) },
      { type: 'stop', at: at(40 * MINUTE) },
    ])
    expect(getElapsedSeconds(state, new Date(at(10 * HOUR)))).toBe(38 * 60)
  })
})

describe('getStoppedSessionTimes', () => {
  it('returns null unless the stopwatch is stopped', () => {
    expect(getStoppedSessionTimes(IDLE_STOPWATCH)).toBeNull()
    expect(getStoppedSessionTimes(run([{ type: 'start', at: T0 }]))).toBeNull()
  })

  it('returns ISO instants and the active duration', () => {
    const state = run([
      { type: 'start', at: T0 },
      { type: 'pause', at: at(5 * MINUTE) },
      { type: 'resume', at: at(6 * MINUTE) },
      { type: 'stop', at: at(26 * MINUTE + 500) },
    ])
    expect(getStoppedSessionTimes(state)).toEqual({
      startedAt: '2026-11-30T09:00:00.000Z',
      endedAt: '2026-11-30T09:26:00.500Z',
      durationSeconds: 25 * 60,
    })
  })

  it('never reports more active time than wall time', () => {
    const state = run([
      { type: 'start', at: T0 },
      { type: 'stop', at: at(60 * SECOND + 999) },
    ])
    const times = getStoppedSessionTimes(state)
    expect(times?.durationSeconds).toBe(60)
    expect(
      Date.parse(times?.endedAt ?? '') - Date.parse(times?.startedAt ?? ''),
    ).toBeGreaterThanOrEqual(60 * SECOND)
  })

  it('reports exactly 60 s and 59 s sessions', () => {
    const sixty = run([
      { type: 'start', at: T0 },
      { type: 'stop', at: at(60 * SECOND) },
    ])
    const fiftyNine = run([
      { type: 'start', at: T0 },
      { type: 'stop', at: at(59 * SECOND) },
    ])
    expect(getStoppedSessionTimes(sixty)?.durationSeconds).toBe(60)
    expect(getStoppedSessionTimes(fiftyNine)?.durationSeconds).toBe(59)
  })
})
