import { describe, expect, it } from 'vitest'
import {
  MIN_SESSION_SECONDS,
  getFocusMinutes,
  shouldDiscardSession,
} from '@/lib/time/session'

describe('shouldDiscardSession', () => {
  it('uses a one-minute minimum', () => {
    expect(MIN_SESSION_SECONDS).toBe(60)
  })

  it.each([0, 1, 59])('discards a %i s session', (seconds) => {
    expect(shouldDiscardSession(seconds)).toBe(true)
  })

  it.each([60, 61, 3600])('keeps a %i s session', (seconds) => {
    expect(shouldDiscardSession(seconds)).toBe(false)
  })
})

describe('getFocusMinutes', () => {
  it.each([
    [60, 1],
    [119, 1],
    [120, 2],
    [25 * 60, 25],
    [3599, 59],
    [0, 0],
    [-30, 0],
  ])('%i s is %i min', (seconds, minutes) => {
    expect(getFocusMinutes(seconds)).toBe(minutes)
  })
})
