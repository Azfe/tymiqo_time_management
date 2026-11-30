import { describe, expect, it } from 'vitest'
import {
  IDLE_POMODORO,
  pomodoroReducer,
  type PomodoroDurations,
  type PomodoroEvent,
  type PomodoroState,
} from '@/lib/time/pomodoro'
import {
  IDLE_TIMER,
  isTimerActive,
  parseStoredTimer,
  serializeTimer,
  type TimerState,
} from '@/lib/time/timer-storage'

const T0 = Date.UTC(2026, 10, 30, 9, 0, 0)
const MINUTE = 60_000
const CATEGORY = '6f1c2b0e-8d4a-4c3b-9e2f-1a2b3c4d5e6f'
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

const startFocus: PomodoroEvent = {
  type: 'start',
  at: T0,
  sessionId: SESSION_1,
  durations: DEFAULTS,
  categoryId: CATEGORY,
}

const focus = run([startFocus])
const pausedFocus = run([
  startFocus,
  { type: 'pause', at: T0 + 5 * MINUTE },
  { type: 'resume', at: T0 + 7 * MINUTE },
  { type: 'pause', at: T0 + 10 * MINUTE },
])
const shortBreak = run([startFocus, { type: 'tick', at: T0 + 26 * MINUTE }])
const waiting = run([startFocus, { type: 'tick', at: T0 + 31 * MINUTE }])
const idleWithPending = run([
  startFocus,
  { type: 'stop', at: T0 + 26 * MINUTE },
])

const focusBlock = {
  phase: 'focus',
  sessionId: SESSION_1,
  startedAt: T0,
  endsAt: T0 + 25 * MINUTE,
  pauses: [],
}

function pomodoro(state: PomodoroState): TimerState {
  return { mode: 'pomodoro', pomodoro: state }
}

function stored(state: unknown, extra: Record<string, unknown> = {}): string {
  return JSON.stringify({
    version: 1,
    mode: 'pomodoro',
    pomodoro: state,
    ...extra,
  })
}

describe('Pomodoro storage', () => {
  it.each([
    ['a running focus', focus],
    ['a paused focus', pausedFocus],
    ['a break', shortBreak],
    ['a waiting cycle', waiting],
    ['an idle Pomodoro with unsaved sessions', idleWithPending],
  ])('round-trips %s', (_name, state) => {
    const serialized = serializeTimer(pomodoro(state))
    expect(JSON.parse(serialized ?? '')).toEqual({
      version: 1,
      mode: 'pomodoro',
      pomodoro: state,
    })
    expect(parseStoredTimer(serialized)).toEqual(pomodoro(state))
  })

  it('does not store an idle Pomodoro without unsaved sessions', () => {
    expect(serializeTimer(pomodoro(IDLE_POMODORO))).toBeNull()
    expect(isTimerActive(pomodoro(IDLE_POMODORO))).toBe(false)
    expect(parseStoredTimer(stored(IDLE_POMODORO))).toEqual(IDLE_TIMER)
  })

  it('is active while a cycle runs or sessions are unsaved', () => {
    expect(isTimerActive(pomodoro(focus))).toBe(true)
    expect(isTimerActive(pomodoro(idleWithPending))).toBe(true)
  })

  it('treats a stopwatch stored in Pomodoro mode as idle', () => {
    const stopwatch = { status: 'running', startedAt: T0, pauses: [] }
    expect(
      parseStoredTimer(
        JSON.stringify({ version: 1, mode: 'pomodoro', stopwatch }),
      ),
    ).toEqual(IDLE_TIMER)
  })

  it.each([
    ['another version', stored(focus, { version: 2 })],
    ['an unknown mode', stored(focus, { mode: 'countdown' })],
  ])('treats %s as idle', (_name, raw) => {
    expect(parseStoredTimer(raw)).toEqual(IDLE_TIMER)
  })

  it.each([
    ['an unknown status', { ...focus, status: 'ticking' }],
    ['an unknown phase', { ...focus, block: { ...focusBlock, phase: 'nap' } }],
    [
      'a focus block without a session id',
      {
        ...focus,
        block: { ...focusBlock, sessionId: undefined },
      },
    ],
    ['missing durations', { ...waiting, durations: undefined }],
    [
      'a zero interval',
      { ...waiting, durations: { ...DEFAULTS, longBreakInterval: 0 } },
    ],
    ['a negative counter', { ...waiting, completedFocusBlocks: -1 }],
    ['a paused state without pausedAt', { ...focus, status: 'paused' }],
    [
      'a text start',
      { ...focus, block: { ...focusBlock, startedAt: '09:00' } },
    ],
    [
      'a pending session shorter than 60 s',
      {
        ...idleWithPending,
        pending: [{ ...idleWithPending.pending[0], durationSeconds: 59 }],
      },
    ],
    [
      'a pending session with an invalid id',
      {
        ...idleWithPending,
        pending: [{ ...idleWithPending.pending[0], id: 'x' }],
      },
    ],
  ])('treats %s as idle', (_name, state) => {
    expect(parseStoredTimer(stored(state))).toEqual(IDLE_TIMER)
  })

  it.each([
    [
      'a block ending before its start',
      {
        ...focus,
        block: {
          phase: 'focus',
          sessionId: SESSION_2,
          startedAt: T0,
          endsAt: T0,
          pauses: [],
        },
      },
    ],
    [
      'a pause before the block start',
      {
        ...focus,
        block: {
          phase: 'focus',
          sessionId: SESSION_2,
          startedAt: T0,
          endsAt: T0 + 26 * MINUTE,
          pauses: [{ from: T0 - MINUTE, to: T0 }],
        },
      },
    ],
    [
      'overlapping pauses',
      {
        ...focus,
        block: {
          phase: 'focus',
          sessionId: SESSION_2,
          startedAt: T0,
          endsAt: T0 + 30 * MINUTE,
          pauses: [
            { from: T0 + MINUTE, to: T0 + 3 * MINUTE },
            { from: T0 + 2 * MINUTE, to: T0 + 4 * MINUTE },
          ],
        },
      },
    ],
    [
      'a pausedAt before the last pause',
      { ...pausedFocus, pausedAt: T0 + MINUTE },
    ],
    [
      'a pausedAt after the block end',
      { ...pausedFocus, pausedAt: T0 + 60 * MINUTE },
    ],
    [
      'a pending session ending before it starts',
      {
        ...idleWithPending,
        pending: [{ ...idleWithPending.pending[0], endedAt: T0 - MINUTE }],
      },
    ],
    [
      'a pending session longer than its wall time',
      {
        ...idleWithPending,
        pending: [{ ...idleWithPending.pending[0], durationSeconds: 26 * 60 }],
      },
    ],
  ])('treats an inconsistent state with %s as idle', (_name, state) => {
    expect(parseStoredTimer(stored(state))).toEqual(IDLE_TIMER)
  })

  it('keeps the cycle but drops a malformed category', () => {
    const timer = parseStoredTimer(stored({ ...focus, categoryId: 'study' }))
    expect(timer).toEqual({
      mode: 'pomodoro',
      pomodoro: { ...focus, categoryId: null },
    })
  })

  it('keeps a pending session but drops its malformed category', () => {
    const [session] = idleWithPending.pending
    const timer = parseStoredTimer(
      stored({
        ...idleWithPending,
        pending: [{ ...session, categoryId: 'study' }],
      }),
    )
    expect(timer).toEqual({
      mode: 'pomodoro',
      pomodoro: {
        ...idleWithPending,
        pending: [{ ...session, categoryId: null }],
      },
    })
  })

  it('drops unknown fields', () => {
    expect(parseStoredTimer(stored({ ...waiting, userId: 'someone' }))).toEqual(
      pomodoro(waiting),
    )
  })
})
