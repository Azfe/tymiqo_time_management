import { describe, expect, it } from 'vitest'
import {
  IDLE_POMODORO,
  getCycleProgress,
  getFocusSecondsAt,
  getPomodoroStage,
  getRemainingSeconds,
  isPomodoroActive,
  needsCatchUp,
  pomodoroReducer,
  type PendingFocusSession,
  type PomodoroDurations,
  type PomodoroEvent,
  type PomodoroState,
} from '@/lib/time/pomodoro'

const T0 = Date.UTC(2026, 10, 30, 9, 0, 0)
const SECOND = 1000
const MINUTE = 60 * SECOND
const CATEGORY = '6f1c2b0e-8d4a-4c3b-9e2f-1a2b3c4d5e6f'
const DEFAULTS: PomodoroDurations = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakInterval: 4,
}

function id(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
}

function start(
  at: number,
  n = 1,
  durations: PomodoroDurations = DEFAULTS,
): PomodoroEvent {
  return {
    type: 'start',
    at,
    sessionId: id(n),
    durations,
    categoryId: CATEGORY,
  }
}

function run(
  events: PomodoroEvent[],
  initial: PomodoroState = IDLE_POMODORO,
): PomodoroState {
  return events.reduce(pomodoroReducer, initial)
}

function focusSession(
  n: number,
  startedAt: number,
  minutes = 25,
): PendingFocusSession {
  return {
    id: id(n),
    startedAt,
    endedAt: startedAt + minutes * MINUTE,
    durationSeconds: minutes * 60,
    categoryId: CATEGORY,
  }
}

describe('pomodoroReducer: starting', () => {
  it('starts a focus block from idle with the given durations', () => {
    expect(run([start(T0)])).toEqual({
      status: 'running',
      categoryId: CATEGORY,
      durations: DEFAULTS,
      completedFocusBlocks: 0,
      pending: [],
      block: {
        phase: 'focus',
        sessionId: id(1),
        startedAt: T0,
        endsAt: T0 + 25 * MINUTE,
        pauses: [],
      },
    })
  })

  it('starts without a category when none is given', () => {
    const state = run([
      { type: 'start', at: T0, sessionId: id(1), durations: DEFAULTS },
    ])
    expect(state.status === 'running' && state.categoryId).toBeNull()
  })

  it('ignores a second start while a block runs', () => {
    const running = run([start(T0)])
    expect(pomodoroReducer(running, start(T0 + MINUTE, 2))).toBe(running)
  })

  it.each<PomodoroEvent>([
    { type: 'pause', at: T0 },
    { type: 'resume', at: T0 },
    { type: 'tick', at: T0 },
    { type: 'skipBreak', at: T0 },
    { type: 'stop', at: T0 },
  ])('ignores $type while idle', (event) => {
    expect(pomodoroReducer(IDLE_POMODORO, event)).toBe(IDLE_POMODORO)
  })
})

describe('pomodoroReducer: full cycle', () => {
  it('runs focus → short break → … → long break after 4 blocks', () => {
    let state = run([start(T0)])
    let t = T0
    for (let n = 1; n <= 4; n++) {
      if (n > 1) state = pomodoroReducer(state, start(t, n))
      t += 25 * MINUTE
      state = pomodoroReducer(state, { type: 'tick', at: t })
      expect(getPomodoroStage(state)).toBe(n < 4 ? 'shortBreak' : 'longBreak')
      expect(state.status === 'running' && state.completedFocusBlocks).toBe(n)
      expect(state.pending.at(-1)).toEqual(focusSession(n, t - 25 * MINUTE))

      const breakMinutes = n < 4 ? 5 : 15
      t += breakMinutes * MINUTE
      state = pomodoroReducer(state, { type: 'tick', at: t })
      expect(state.status).toBe('waiting')
    }
    expect(state.pending).toHaveLength(4)
    // The counter restarts after the long break.
    expect(state.status === 'waiting' && state.completedFocusBlocks).toBe(0)
  })

  it('takes the long break every `longBreakInterval` blocks', () => {
    const durations = { ...DEFAULTS, longBreakInterval: 2 }
    const state = run([
      start(T0, 1, durations),
      { type: 'tick', at: T0 + 25 * MINUTE },
      { type: 'tick', at: T0 + 30 * MINUTE },
      start(T0 + 30 * MINUTE, 2, durations),
      { type: 'tick', at: T0 + 55 * MINUTE },
    ])
    expect(getPomodoroStage(state)).toBe('longBreak')
    expect(state.status === 'running' && state.block.endsAt).toBe(
      T0 + 70 * MINUTE,
    )
  })

  it('does not change before the block ends', () => {
    const running = run([start(T0)])
    expect(
      pomodoroReducer(running, { type: 'tick', at: T0 + 25 * MINUTE - 1 }),
    ).toBe(running)
  })

  it('keeps the category for every focus block of the cycle', () => {
    const state = run([
      start(T0),
      { type: 'tick', at: T0 + 30 * MINUTE },
      {
        type: 'start',
        at: T0 + 31 * MINUTE,
        sessionId: id(2),
        durations: DEFAULTS,
        categoryId: null,
      },
      { type: 'tick', at: T0 + 56 * MINUTE },
    ])
    expect(state.pending.map(({ categoryId }) => categoryId)).toEqual([
      CATEGORY,
      CATEGORY,
    ])
  })

  it('never saves breaks', () => {
    const state = run([start(T0), { type: 'tick', at: T0 + 30 * MINUTE }])
    expect(state.pending).toEqual([focusSession(1, T0)])
  })
})

describe('pomodoroReducer: settings captured per block', () => {
  it('uses the durations given when each focus block starts', () => {
    const longer = { ...DEFAULTS, focusMinutes: 50, shortBreakMinutes: 10 }
    const state = run([
      start(T0),
      { type: 'tick', at: T0 + 30 * MINUTE },
      start(T0 + 30 * MINUTE, 2, longer),
    ])
    expect(state.status === 'running' && state.block.endsAt).toBe(
      T0 + 80 * MINUTE,
    )
    const inBreak = pomodoroReducer(state, {
      type: 'tick',
      at: T0 + 80 * MINUTE,
    })
    expect(inBreak.status === 'running' && inBreak.block.endsAt).toBe(
      T0 + 90 * MINUTE,
    )
    expect(inBreak.pending.at(-1)).toEqual(
      focusSession(2, T0 + 30 * MINUTE, 50),
    )
  })

  it('takes a long break when a lower interval is reached mid-cycle', () => {
    const state = run([
      start(T0),
      { type: 'tick', at: T0 + 30 * MINUTE },
      start(T0 + 30 * MINUTE, 2, { ...DEFAULTS, longBreakInterval: 2 }),
      { type: 'tick', at: T0 + 55 * MINUTE },
    ])
    expect(getPomodoroStage(state)).toBe('longBreak')
  })
})

describe('pomodoroReducer: pauses', () => {
  it('moves endsAt forward by every pause', () => {
    const state = run([
      start(T0),
      { type: 'pause', at: T0 + 10 * MINUTE },
      { type: 'resume', at: T0 + 13 * MINUTE },
      { type: 'pause', at: T0 + 20 * MINUTE },
      { type: 'resume', at: T0 + 22 * MINUTE },
    ])
    expect(state.status === 'running' && state.block).toEqual({
      phase: 'focus',
      sessionId: id(1),
      startedAt: T0,
      endsAt: T0 + 30 * MINUTE,
      pauses: [
        { from: T0 + 10 * MINUTE, to: T0 + 13 * MINUTE },
        { from: T0 + 20 * MINUTE, to: T0 + 22 * MINUTE },
      ],
    })
    const done = pomodoroReducer(state, { type: 'tick', at: T0 + 30 * MINUTE })
    // Pauses do not count: 25 active minutes over 30 wall minutes.
    expect(done.pending).toEqual([
      { ...focusSession(1, T0), endedAt: T0 + 30 * MINUTE },
    ])
  })

  it('never ends a paused block', () => {
    const paused = run([start(T0), { type: 'pause', at: T0 + MINUTE }])
    expect(
      pomodoroReducer(paused, { type: 'tick', at: T0 + 99 * MINUTE }),
    ).toBe(paused)
  })

  it('pauses and resumes a break', () => {
    const state = run([
      start(T0),
      { type: 'tick', at: T0 + 25 * MINUTE },
      { type: 'pause', at: T0 + 26 * MINUTE },
      { type: 'resume', at: T0 + 36 * MINUTE },
    ])
    expect(state.status === 'running' && state.block.endsAt).toBe(
      T0 + 40 * MINUTE,
    )
  })

  it('clamps instants that go back in time', () => {
    const state = run([
      start(T0),
      { type: 'pause', at: T0 - MINUTE },
      { type: 'resume', at: T0 - 2 * MINUTE },
    ])
    expect(state.status === 'running' && state.block).toMatchObject({
      endsAt: T0 + 25 * MINUTE,
      pauses: [{ from: T0, to: T0 }],
    })
  })

  it('applies a pause after a block ended in the background to the break', () => {
    const state = run([start(T0), { type: 'pause', at: T0 + 27 * MINUTE }])
    expect(getPomodoroStage(state)).toBe('shortBreak')
    expect(state.status).toBe('paused')
    expect(state.pending).toEqual([focusSession(1, T0)])
  })
})

describe('pomodoroReducer: background catch-up', () => {
  it('saves a focus that ended while away with its real end', () => {
    const state = run([start(T0), { type: 'tick', at: T0 + 27 * MINUTE }])
    expect(state.pending).toEqual([focusSession(1, T0)])
    expect(state.status === 'running' && state.block).toEqual({
      phase: 'shortBreak',
      startedAt: T0 + 25 * MINUTE,
      endsAt: T0 + 30 * MINUTE,
      pauses: [],
    })
  })

  it('goes straight to waiting when the break also ended', () => {
    const state = run([start(T0), { type: 'tick', at: T0 + 3 * 60 * MINUTE }])
    expect(state).toEqual({
      status: 'waiting',
      categoryId: CATEGORY,
      durations: DEFAULTS,
      completedFocusBlocks: 1,
      pending: [focusSession(1, T0)],
    })
  })

  it('ends at the exact endsAt instant', () => {
    expect(
      getPomodoroStage(
        run([start(T0), { type: 'tick', at: T0 + 25 * MINUTE }]),
      ),
    ).toBe('shortBreak')
  })

  it('resets the counter when a long break ended in the background', () => {
    const durations = { ...DEFAULTS, longBreakInterval: 2 }
    const state = run([
      start(T0, 1, durations),
      { type: 'tick', at: T0 + 30 * MINUTE },
      start(T0 + 30 * MINUTE, 2, durations),
      { type: 'tick', at: T0 + 10 * 60 * MINUTE },
    ])
    expect(state.status).toBe('waiting')
    expect(state.status === 'waiting' && state.completedFocusBlocks).toBe(0)
    expect(state.pending).toHaveLength(2)
  })

  it('needs a catch-up only when a running block reached its end', () => {
    const running = run([start(T0)])
    expect(needsCatchUp(running, T0 + 25 * MINUTE - 1)).toBe(false)
    expect(needsCatchUp(running, T0 + 25 * MINUTE)).toBe(true)
    const paused = pomodoroReducer(running, { type: 'pause', at: T0 })
    expect(needsCatchUp(paused, T0 + 99 * MINUTE)).toBe(false)
    expect(needsCatchUp(IDLE_POMODORO, T0)).toBe(false)
  })
})

describe('pomodoroReducer: stop', () => {
  it('saves the focus actually done when stopped after ≥ 60 s', () => {
    const state = run([
      start(T0),
      { type: 'pause', at: T0 + 5 * MINUTE },
      { type: 'resume', at: T0 + 8 * MINUTE },
      { type: 'stop', at: T0 + 10 * MINUTE },
    ])
    expect(state).toEqual({
      status: 'idle',
      pending: [
        {
          ...focusSession(1, T0),
          endedAt: T0 + 10 * MINUTE,
          durationSeconds: 7 * 60,
        },
      ],
    })
  })

  it('saves exactly 60 s', () => {
    const state = run([start(T0), { type: 'stop', at: T0 + MINUTE }])
    expect(state.pending.map((s) => s.durationSeconds)).toEqual([60])
  })

  it('discards a focus shorter than 60 s', () => {
    const state = run([start(T0), { type: 'stop', at: T0 + 59 * SECOND }])
    expect(state).toEqual(IDLE_POMODORO)
  })

  it('ends a paused focus when it was paused', () => {
    const state = run([
      start(T0),
      { type: 'pause', at: T0 + 2 * MINUTE },
      { type: 'stop', at: T0 + 20 * MINUTE },
    ])
    expect(state.pending).toEqual([
      {
        ...focusSession(1, T0),
        endedAt: T0 + 2 * MINUTE,
        durationSeconds: 120,
      },
    ])
  })

  it('stops during a break without saving it', () => {
    const state = run([
      start(T0),
      { type: 'tick', at: T0 + 26 * MINUTE },
      { type: 'stop', at: T0 + 28 * MINUTE },
    ])
    expect(state).toEqual({ status: 'idle', pending: [focusSession(1, T0)] })
  })

  it('stops while waiting and resets the cycle', () => {
    const waiting = run([start(T0), { type: 'tick', at: T0 + 30 * MINUTE }])
    const stopped = pomodoroReducer(waiting, {
      type: 'stop',
      at: T0 + 31 * MINUTE,
    })
    expect(stopped).toEqual({ status: 'idle', pending: [focusSession(1, T0)] })
    const next = pomodoroReducer(stopped, start(T0 + 32 * MINUTE, 2))
    expect(next.status === 'running' && next.completedFocusBlocks).toBe(0)
  })

  it('saves the full block when it ended before the stop', () => {
    const state = run([start(T0), { type: 'stop', at: T0 + 26 * MINUTE }])
    expect(state).toEqual({ status: 'idle', pending: [focusSession(1, T0)] })
  })
})

describe('pomodoroReducer: skip break', () => {
  it('skips a short break to waiting', () => {
    const state = run([
      start(T0),
      { type: 'tick', at: T0 + 25 * MINUTE },
      { type: 'skipBreak', at: T0 + 26 * MINUTE },
    ])
    expect(state.status).toBe('waiting')
    expect(state.status === 'waiting' && state.completedFocusBlocks).toBe(1)
  })

  it('skips a paused long break and resets the counter', () => {
    const durations = { ...DEFAULTS, longBreakInterval: 2 }
    const state = run([
      start(T0, 1, durations),
      { type: 'tick', at: T0 + 30 * MINUTE },
      start(T0 + 30 * MINUTE, 2, durations),
      { type: 'tick', at: T0 + 55 * MINUTE },
      { type: 'pause', at: T0 + 56 * MINUTE },
      { type: 'skipBreak', at: T0 + 57 * MINUTE },
    ])
    expect(state.status === 'waiting' && state.completedFocusBlocks).toBe(0)
  })

  it('does not skip a focus block', () => {
    const running = run([start(T0)])
    expect(
      pomodoroReducer(running, { type: 'skipBreak', at: T0 + MINUTE }),
    ).toBe(running)
  })
})

describe('pomodoroReducer: pending sessions', () => {
  const withPending = run([start(T0), { type: 'tick', at: T0 + 26 * MINUTE }])

  it('removes a saved session', () => {
    const state = pomodoroReducer(withPending, {
      type: 'sessionSaved',
      id: id(1),
    })
    expect(state.pending).toEqual([])
    expect(getPomodoroStage(state)).toBe('shortBreak')
  })

  it('ignores an unknown saved id', () => {
    expect(
      pomodoroReducer(withPending, { type: 'sessionSaved', id: id(9) }),
    ).toBe(withPending)
  })

  it('clears the category of one pending session', () => {
    const state = pomodoroReducer(withPending, {
      type: 'clearSessionCategory',
      id: id(1),
    })
    expect(state.pending).toEqual([
      { ...focusSession(1, T0), categoryId: null },
    ])
    expect(
      pomodoroReducer(state, { type: 'clearSessionCategory', id: id(1) }),
    ).toBe(state)
  })

  it('discards every pending session', () => {
    const idle = pomodoroReducer(withPending, {
      type: 'stop',
      at: T0 + 27 * MINUTE,
    })
    expect(pomodoroReducer(idle, { type: 'discardPending' })).toEqual(
      IDLE_POMODORO,
    )
    expect(pomodoroReducer(IDLE_POMODORO, { type: 'discardPending' })).toBe(
      IDLE_POMODORO,
    )
  })

  it('keeps pending sessions across a new cycle', () => {
    const idle = pomodoroReducer(withPending, {
      type: 'stop',
      at: T0 + 27 * MINUTE,
    })
    const state = run(
      [start(T0 + 30 * MINUTE, 2), { type: 'tick', at: T0 + 55 * MINUTE }],
      idle,
    )
    expect(state.pending.map((s) => s.id)).toEqual([id(1), id(2)])
  })

  it('is active while sessions are unsaved', () => {
    const idle = pomodoroReducer(withPending, {
      type: 'stop',
      at: T0 + 27 * MINUTE,
    })
    expect(isPomodoroActive(idle)).toBe(true)
    expect(isPomodoroActive(IDLE_POMODORO)).toBe(false)
    expect(isPomodoroActive(withPending)).toBe(true)
  })
})

describe('getRemainingSeconds', () => {
  const running = run([start(T0)])

  it('rounds up the time left', () => {
    expect(getRemainingSeconds(running, T0)).toBe(25 * 60)
    expect(getRemainingSeconds(running, T0 + 500)).toBe(25 * 60)
    expect(getRemainingSeconds(running, T0 + SECOND)).toBe(25 * 60 - 1)
    expect(getRemainingSeconds(running, T0 + 25 * MINUTE + 5)).toBe(0)
  })

  it('never exceeds the block for a `now` before the start', () => {
    expect(getRemainingSeconds(running, 0)).toBe(25 * 60)
  })

  it('freezes while paused', () => {
    const paused = pomodoroReducer(running, {
      type: 'pause',
      at: T0 + 10 * MINUTE,
    })
    expect(getRemainingSeconds(paused, T0 + 99 * MINUTE)).toBe(15 * 60)
  })

  it('is null without a block', () => {
    expect(getRemainingSeconds(IDLE_POMODORO, T0)).toBeNull()
    const waiting = run([{ type: 'tick', at: T0 + 30 * MINUTE }], running)
    expect(getRemainingSeconds(waiting, T0 + 30 * MINUTE)).toBeNull()
  })
})

describe('getFocusSecondsAt', () => {
  it('returns the active focus seconds', () => {
    const state = run([
      start(T0),
      { type: 'pause', at: T0 + MINUTE },
      { type: 'resume', at: T0 + 2 * MINUTE },
    ])
    expect(getFocusSecondsAt(state, T0 + 2 * MINUTE + 59 * SECOND)).toBe(119)
  })

  it('uses the pause instant for a paused focus', () => {
    const paused = run([start(T0), { type: 'pause', at: T0 + 30 * SECOND }])
    expect(getFocusSecondsAt(paused, T0 + 10 * MINUTE)).toBe(30)
  })

  it('is null outside a focus block', () => {
    const running = run([start(T0)])
    expect(getFocusSecondsAt(running, T0 + 26 * MINUTE)).toBeNull()
    expect(getFocusSecondsAt(IDLE_POMODORO, T0)).toBeNull()
  })
})

describe('getCycleProgress', () => {
  it('shows the next block while idle, from the settings', () => {
    expect(getCycleProgress(IDLE_POMODORO, DEFAULTS)).toEqual({
      current: 1,
      total: 4,
    })
  })

  it('follows the cycle', () => {
    const focus1 = run([start(T0)])
    expect(getCycleProgress(focus1, DEFAULTS)).toEqual({ current: 1, total: 4 })
    const break1 = pomodoroReducer(focus1, {
      type: 'tick',
      at: T0 + 25 * MINUTE,
    })
    expect(getCycleProgress(break1, DEFAULTS)).toEqual({ current: 1, total: 4 })
    const waiting = pomodoroReducer(break1, {
      type: 'tick',
      at: T0 + 30 * MINUTE,
    })
    expect(getCycleProgress(waiting, DEFAULTS)).toEqual({
      current: 2,
      total: 4,
    })
  })

  it('uses the captured interval during a cycle', () => {
    const state = run([start(T0, 1, { ...DEFAULTS, longBreakInterval: 2 })])
    expect(getCycleProgress(state, DEFAULTS)).toEqual({ current: 1, total: 2 })
  })
})

describe('getPomodoroStage', () => {
  it('names every stage', () => {
    expect(getPomodoroStage(IDLE_POMODORO)).toBe('idle')
    const running = run([start(T0)])
    expect(getPomodoroStage(running)).toBe('focus')
    expect(
      getPomodoroStage(
        pomodoroReducer(running, { type: 'tick', at: T0 + 30 * MINUTE }),
      ),
    ).toBe('waiting')
  })
})
