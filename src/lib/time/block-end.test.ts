import { describe, expect, it } from 'vitest'
import {
  BLOCK_END_NOTICE_MAX_AGE_MS,
  getLastBlockEnd,
  isRecentBlockEnd,
} from '@/lib/time/block-end'
import {
  IDLE_POMODORO,
  pomodoroReducer,
  type PomodoroDurations,
  type PomodoroEvent,
  type PomodoroState,
} from '@/lib/time/pomodoro'

const T0 = Date.UTC(2026, 10, 30, 9, 0, 0)
const MINUTE = 60_000
const SESSION_1 = '00000000-0000-4000-8000-000000000001'
const SESSION_2 = '00000000-0000-4000-8000-000000000002'
const DEFAULTS: PomodoroDurations = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakInterval: 4,
}

function run(events: PomodoroEvent[]): PomodoroState {
  return events.reduce(pomodoroReducer, IDLE_POMODORO)
}

function start(at: number, sessionId = SESSION_1): PomodoroEvent {
  return { type: 'start', at, sessionId, durations: DEFAULTS }
}

const focus = run([start(T0)])

describe('getLastBlockEnd', () => {
  it('returns null while the block is still running', () => {
    expect(getLastBlockEnd(focus, T0 + 25 * MINUTE - 1)).toBeNull()
  })

  it('returns null when nothing runs', () => {
    expect(getLastBlockEnd(IDLE_POMODORO, T0)).toBeNull()
  })

  it('returns null for a paused block, even past its end', () => {
    const paused = run([start(T0), { type: 'pause', at: T0 + MINUTE }])
    expect(getLastBlockEnd(paused, T0 + 60 * MINUTE)).toBeNull()
  })

  it('reports a focus end exactly at endsAt, followed by a short break', () => {
    expect(getLastBlockEnd(focus, T0 + 25 * MINUTE)).toEqual({
      phase: 'focus',
      endedAt: T0 + 25 * MINUTE,
      nextBreak: { phase: 'shortBreak', minutes: 5 },
    })
  })

  it('reports a long break after the fourth focus block', () => {
    let state = focus
    for (let block = 1; block < 4; block++) {
      const breakEnds = T0 + block * 30 * MINUTE
      state = pomodoroReducer(state, { type: 'tick', at: breakEnds })
      state = pomodoroReducer(
        state,
        start(breakEnds, block % 2 ? SESSION_2 : SESSION_1),
      )
    }
    const focusEnds = T0 + 3 * 30 * MINUTE + 25 * MINUTE
    expect(getLastBlockEnd(state, focusEnds)).toEqual({
      phase: 'focus',
      endedAt: focusEnds,
      nextBreak: { phase: 'longBreak', minutes: 15 },
    })
  })

  it('uses the end moved forward by pauses', () => {
    const resumed = run([
      start(T0),
      { type: 'pause', at: T0 + 5 * MINUTE },
      { type: 'resume', at: T0 + 7 * MINUTE },
    ])
    expect(getLastBlockEnd(resumed, T0 + 26 * MINUTE)).toBeNull()
    expect(getLastBlockEnd(resumed, T0 + 27 * MINUTE)?.endedAt).toBe(
      T0 + 27 * MINUTE,
    )
  })

  it('reports a break end with no next break', () => {
    const shortBreak = run([start(T0), { type: 'tick', at: T0 + 25 * MINUTE }])
    expect(getLastBlockEnd(shortBreak, T0 + 30 * MINUTE)).toEqual({
      phase: 'shortBreak',
      endedAt: T0 + 30 * MINUTE,
      nextBreak: null,
    })
  })

  it('reports only the last block when several ended at once', () => {
    expect(getLastBlockEnd(focus, T0 + 45 * MINUTE)).toEqual({
      phase: 'shortBreak',
      endedAt: T0 + 30 * MINUTE,
      nextBreak: null,
    })
  })

  it('does not change the given state', () => {
    const copy = structuredClone(focus)
    getLastBlockEnd(focus, T0 + 45 * MINUTE)
    expect(focus).toEqual(copy)
  })
})

describe('isRecentBlockEnd', () => {
  const endedAt = T0 + 25 * MINUTE

  it('accepts a block that ended just now', () => {
    expect(isRecentBlockEnd(endedAt, endedAt)).toBe(true)
  })

  it('accepts a block that ended exactly at the maximum age', () => {
    expect(
      isRecentBlockEnd(endedAt, endedAt + BLOCK_END_NOTICE_MAX_AGE_MS),
    ).toBe(true)
  })

  it('rejects a block that ended just after the maximum age', () => {
    expect(
      isRecentBlockEnd(endedAt, endedAt + BLOCK_END_NOTICE_MAX_AGE_MS + 1),
    ).toBe(false)
  })

  it('rejects a block processed long after it ended (e.g. on reload)', () => {
    expect(isRecentBlockEnd(endedAt, endedAt + 60 * MINUTE)).toBe(false)
  })

  it('rejects an end in the future (clock changes)', () => {
    expect(isRecentBlockEnd(endedAt, endedAt - 1)).toBe(false)
  })

  it('accepts a custom maximum age', () => {
    expect(isRecentBlockEnd(endedAt, endedAt + 30_000, 30_000)).toBe(true)
    expect(isRecentBlockEnd(endedAt, endedAt + 30_001, 30_000)).toBe(false)
  })
})
