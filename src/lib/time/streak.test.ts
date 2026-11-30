import { describe, expect, it } from 'vitest'
import { getStreak } from '@/lib/time/streak'
import { getDailyTotals, getLastNDays } from '@/lib/time/totals'

const MADRID = 'Europe/Madrid'
const TODAY = '2026-11-30'
const GOAL = 3 * 3600

/** Daily totals ending today: `seconds[i]` is the total of day `i`, oldest first. */
function totals(seconds: number[]) {
  const days = getLastNDays(
    new Date('2026-11-30T10:00:00Z'),
    MADRID,
    seconds.length,
  )
  return days.map((day, index) => ({ day, seconds: seconds[index] }))
}

describe('getStreak', () => {
  it('returns null without a daily goal', () => {
    expect(getStreak(totals([GOAL, GOAL]), null, TODAY)).toBeNull()
  })

  it('returns null with a goal that is not positive', () => {
    expect(getStreak(totals([GOAL]), 0, TODAY)).toBeNull()
  })

  it('is 0 without any time', () => {
    expect(getStreak(totals([0, 0, 0]), GOAL, TODAY)).toEqual({
      days: 0,
      todayMet: false,
      reachesWindowStart: false,
    })
  })

  it('is 0 without any data', () => {
    expect(getStreak([], GOAL, TODAY)).toEqual({
      days: 0,
      todayMet: false,
      reachesWindowStart: false,
    })
  })

  it('is 1 when only today meets the goal', () => {
    expect(getStreak(totals([0, 0, GOAL]), GOAL, TODAY)).toEqual({
      days: 1,
      todayMet: true,
      reachesWindowStart: false,
    })
  })

  it('is 2 when yesterday and today meet the goal (CP-26)', () => {
    expect(getStreak(totals([0, GOAL + 60, GOAL]), GOAL, TODAY)).toEqual({
      days: 2,
      todayMet: true,
      reachesWindowStart: false,
    })
  })

  it('stays alive when yesterday met the goal and today not yet', () => {
    expect(getStreak(totals([0, GOAL, 3600]), GOAL, TODAY)).toEqual({
      days: 1,
      todayMet: false,
      reachesWindowStart: false,
    })
  })

  it('stops at the first day below the goal', () => {
    expect(
      getStreak(totals([GOAL, GOAL, GOAL - 1, GOAL, GOAL]), GOAL, TODAY),
    ).toEqual({ days: 2, todayMet: true, reachesWindowStart: false })
  })

  it('is 0 when the gap is yesterday', () => {
    expect(getStreak(totals([GOAL, 0, 3600]), GOAL, TODAY)).toEqual({
      days: 0,
      todayMet: false,
      reachesWindowStart: false,
    })
  })

  it('counts a total exactly equal to the goal as met', () => {
    expect(getStreak(totals([GOAL, GOAL]), GOAL, TODAY)?.todayMet).toBe(true)
    expect(getStreak(totals([GOAL - 1, GOAL]), GOAL, TODAY)?.days).toBe(1)
  })

  it('marks a streak that reaches the oldest day of the data', () => {
    expect(getStreak(totals([GOAL, GOAL, GOAL]), GOAL, TODAY)).toEqual({
      days: 3,
      todayMet: true,
      reachesWindowStart: true,
    })
    expect(getStreak(totals([GOAL, GOAL, 0]), GOAL, TODAY)).toEqual({
      days: 2,
      todayMet: false,
      reachesWindowStart: true,
    })
  })

  it('counts across the 23-hour and 25-hour days', () => {
    const goal = 3600
    // 28 to 30 March in Madrid, 29 March lasts 23 hours. The 23:30 sessions
    // are 22:30 UTC on 28 March (UTC+1) and 21:30 UTC on 29 March (UTC+2).
    const march = getDailyTotals(
      [
        { startedAt: '2026-03-28T22:30:00Z', durationSeconds: goal },
        { startedAt: '2026-03-29T21:30:00Z', durationSeconds: goal },
        { startedAt: '2026-03-30T08:00:00Z', durationSeconds: goal },
      ],
      ['2026-03-27', '2026-03-28', '2026-03-29', '2026-03-30'],
      MADRID,
    )
    expect(getStreak(march, goal, '2026-03-30')).toEqual({
      days: 3,
      todayMet: true,
      reachesWindowStart: false,
    })

    // 25 October lasts 25 hours: 00:30 and 23:30 local are the same day.
    const october = getDailyTotals(
      [
        { startedAt: '2026-10-24T22:30:00Z', durationSeconds: goal / 2 },
        { startedAt: '2026-10-25T22:30:00Z', durationSeconds: goal / 2 },
        { startedAt: '2026-10-26T08:00:00Z', durationSeconds: goal },
      ],
      ['2026-10-24', '2026-10-25', '2026-10-26'],
      MADRID,
    )
    expect(getStreak(october, goal, '2026-10-26')).toEqual({
      days: 2,
      todayMet: true,
      reachesWindowStart: false,
    })
  })
})
