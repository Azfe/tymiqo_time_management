import { describe, expect, it } from 'vitest'
import {
  getDailyTotals,
  getLastNDays,
  getPeriodTotals,
  getStatsRangeStart,
  getWeekStartKey,
  startOfWeek,
  type TimedSession,
} from '@/lib/time/totals'

const MADRID = 'Europe/Madrid'
const NEW_YORK = 'America/New_York'

function session(startedAt: string, durationSeconds: number): TimedSession {
  return { startedAt, durationSeconds }
}

describe('startOfWeek', () => {
  it.each([
    // Monday 30 November 2026, 10:00 in Madrid (UTC+1).
    ['2026-11-30T09:00:00Z', MADRID, '2026-11-29T23:00:00.000Z'],
    // Monday 00:30 in Madrid is still Sunday in UTC.
    ['2026-11-29T23:30:00Z', MADRID, '2026-11-29T23:00:00.000Z'],
    // Sunday 23:30 in Madrid belongs to the week that started on 23 November.
    ['2026-11-29T22:30:00Z', MADRID, '2026-11-22T23:00:00.000Z'],
    // Wednesday 2 December.
    ['2026-12-02T11:00:00Z', MADRID, '2026-11-29T23:00:00.000Z'],
    // Sunday 29 March (23-hour day): the week started on Monday 23 in UTC+1.
    ['2026-03-29T10:00:00Z', MADRID, '2026-03-22T23:00:00.000Z'],
    // The next week starts on Monday 30 March in UTC+2.
    ['2026-04-01T10:00:00Z', MADRID, '2026-03-29T22:00:00.000Z'],
    // Sunday 25 October (25-hour day): the week started on Monday 19 in UTC+2.
    ['2026-10-25T19:00:00Z', MADRID, '2026-10-18T22:00:00.000Z'],
    // The next week starts on Monday 26 October in UTC+1.
    ['2026-10-27T10:00:00Z', MADRID, '2026-10-25T23:00:00.000Z'],
    // Sunday 29 November, 22:00 in New York (UTC-5).
    ['2026-11-30T03:00:00Z', NEW_YORK, '2026-11-23T05:00:00.000Z'],
    ['2026-11-30T03:00:00Z', 'UTC', '2026-11-30T00:00:00.000Z'],
  ])('week of %s in %s starts at %s', (now, timeZone, expected) => {
    expect(startOfWeek(new Date(now), timeZone).toISOString()).toBe(expected)
  })
})

describe('getWeekStartKey', () => {
  it.each([
    ['2026-11-30T09:00:00Z', '2026-11-30'],
    ['2026-11-29T22:30:00Z', '2026-11-23'],
    ['2026-12-06T22:59:59Z', '2026-11-30'],
    // Across a month and a year.
    ['2026-12-01T10:00:00Z', '2026-11-30'],
    ['2027-01-01T10:00:00Z', '2026-12-28'],
  ])('Monday of %s in Madrid is %s', (now, expected) => {
    expect(getWeekStartKey(new Date(now), MADRID)).toBe(expected)
  })
})

describe('getLastNDays', () => {
  it('returns today and the 6 previous days, oldest first', () => {
    expect(getLastNDays(new Date('2026-11-30T09:00:00Z'), MADRID, 7)).toEqual([
      '2026-11-24',
      '2026-11-25',
      '2026-11-26',
      '2026-11-27',
      '2026-11-28',
      '2026-11-29',
      '2026-11-30',
    ])
  })

  it('uses today in the given time zone', () => {
    const now = new Date('2026-11-30T03:00:00Z')
    expect(getLastNDays(now, NEW_YORK, 2)).toEqual(['2026-11-28', '2026-11-29'])
    expect(getLastNDays(now, MADRID, 2)).toEqual(['2026-11-29', '2026-11-30'])
  })

  it('skips no day across daylight-saving changes', () => {
    expect(getLastNDays(new Date('2026-03-31T10:00:00Z'), MADRID, 4)).toEqual([
      '2026-03-28',
      '2026-03-29',
      '2026-03-30',
      '2026-03-31',
    ])
    expect(getLastNDays(new Date('2026-10-27T10:00:00Z'), MADRID, 4)).toEqual([
      '2026-10-24',
      '2026-10-25',
      '2026-10-26',
      '2026-10-27',
    ])
  })

  it('returns no days for a count of 0', () => {
    expect(getLastNDays(new Date('2026-11-30T09:00:00Z'), MADRID, 0)).toEqual(
      [],
    )
  })
})

describe('getStatsRangeStart', () => {
  it('starts at the 7-day window when Monday falls inside it', () => {
    // Wednesday 2 December: the window starts on Thursday 26 November,
    // before this week's Monday (30 November).
    const now = new Date('2026-12-02T11:00:00Z')
    expect(getStatsRangeStart(now, MADRID, 7).toISOString()).toBe(
      '2026-11-25T23:00:00.000Z',
    )
  })

  it('starts at Monday when the window starts on Monday', () => {
    // Sunday 29 November: the window is exactly Monday 23 to Sunday 29.
    const now = new Date('2026-11-29T12:00:00Z')
    expect(getStatsRangeStart(now, MADRID, 7).toISOString()).toBe(
      '2026-11-22T23:00:00.000Z',
    )
  })

  it('starts at Monday when the window does not reach it', () => {
    // Sunday 29 November with a 3-day window (27 to 29 November).
    const now = new Date('2026-11-29T12:00:00Z')
    expect(getStatsRangeStart(now, MADRID, 3).toISOString()).toBe(
      '2026-11-22T23:00:00.000Z',
    )
  })

  it('uses the offset of the first day across a daylight-saving change', () => {
    // Tuesday 31 March: the window starts on Wednesday 25 March (UTC+1).
    const now = new Date('2026-03-31T10:00:00Z')
    expect(getStatsRangeStart(now, MADRID, 7).toISOString()).toBe(
      '2026-03-24T23:00:00.000Z',
    )
  })
})

describe('getDailyTotals', () => {
  const days = ['2026-11-28', '2026-11-29', '2026-11-30']

  it('fills every day with zero when there are no sessions', () => {
    expect(getDailyTotals([], days, MADRID)).toEqual([
      { day: '2026-11-28', seconds: 0 },
      { day: '2026-11-29', seconds: 0 },
      { day: '2026-11-30', seconds: 0 },
    ])
  })

  it('returns no totals for no days', () => {
    expect(
      getDailyTotals([session('2026-11-30T09:00:00Z', 600)], [], MADRID),
    ).toEqual([])
  })

  it('adds the sessions of each day in the given order', () => {
    const sessions = [
      session('2026-11-30T09:00:00Z', 1500),
      session('2026-11-28T10:00:00Z', 600),
      session('2026-11-30T15:00:00Z', 3600),
    ]
    expect(getDailyTotals(sessions, days, MADRID)).toEqual([
      { day: '2026-11-28', seconds: 600 },
      { day: '2026-11-29', seconds: 0 },
      { day: '2026-11-30', seconds: 5100 },
    ])
  })

  it('counts Sunday 23:30 and Monday 00:30 on their own days', () => {
    const sessions = [
      session('2026-11-29T22:30:00Z', 1200), // Sunday 23:30 in Madrid
      session('2026-11-29T23:30:00Z', 900), // Monday 00:30 in Madrid
    ]
    expect(getDailyTotals(sessions, days, MADRID)).toEqual([
      { day: '2026-11-28', seconds: 0 },
      { day: '2026-11-29', seconds: 1200 },
      { day: '2026-11-30', seconds: 900 },
    ])
  })

  it('counts a session crossing midnight on the day it started', () => {
    // 23:50 to 00:20 in Madrid.
    const sessions = [session('2026-11-28T22:50:00Z', 1800)]
    expect(getDailyTotals(sessions, days, MADRID)).toEqual([
      { day: '2026-11-28', seconds: 1800 },
      { day: '2026-11-29', seconds: 0 },
      { day: '2026-11-30', seconds: 0 },
    ])
  })

  it('ignores sessions outside the days', () => {
    const sessions = [
      session('2026-11-27T22:59:59Z', 600), // 27 November, 23:59:59
      session('2026-11-30T23:00:00Z', 600), // 1 December, 00:00
    ]
    expect(getDailyTotals(sessions, days, MADRID)).toEqual([
      { day: '2026-11-28', seconds: 0 },
      { day: '2026-11-29', seconds: 0 },
      { day: '2026-11-30', seconds: 0 },
    ])
  })

  it('uses the user time zone', () => {
    // Sunday 29 November, 22:00 in New York; Monday 30 in Madrid.
    const sessions = [session('2026-11-30T03:00:00Z', 1500)]
    expect(getDailyTotals(sessions, days, NEW_YORK)[1]).toEqual({
      day: '2026-11-29',
      seconds: 1500,
    })
    expect(getDailyTotals(sessions, days, MADRID)[2]).toEqual({
      day: '2026-11-30',
      seconds: 1500,
    })
  })

  it('respects 23- and 25-hour days', () => {
    const sessions = [
      session('2026-03-29T21:30:00Z', 600), // 29 March, 23:30 (UTC+2)
      session('2026-03-29T22:30:00Z', 700), // 30 March, 00:30
      session('2026-10-25T22:30:00Z', 800), // 25 October, 23:30 (UTC+1)
      session('2026-10-25T23:30:00Z', 900), // 26 October, 00:30
    ]
    expect(
      getDailyTotals(
        sessions,
        ['2026-03-29', '2026-03-30', '2026-10-25', '2026-10-26'],
        MADRID,
      ),
    ).toEqual([
      { day: '2026-03-29', seconds: 600 },
      { day: '2026-03-30', seconds: 700 },
      { day: '2026-10-25', seconds: 800 },
      { day: '2026-10-26', seconds: 900 },
    ])
  })
})

describe('getPeriodTotals', () => {
  it('returns zero for no sessions', () => {
    expect(
      getPeriodTotals([], new Date('2026-11-30T09:00:00Z'), MADRID),
    ).toEqual({ todaySeconds: 0, weekSeconds: 0 })
  })

  it('adds today and the days since Monday', () => {
    // Wednesday 2 December, 12:00 in Madrid.
    const now = new Date('2026-12-02T11:00:00Z')
    const sessions = [
      session('2026-12-02T08:00:00Z', 1500), // Wednesday
      session('2026-12-01T17:00:00Z', 1800), // Tuesday
      session('2026-11-30T09:00:00Z', 3600), // Monday
      session('2026-11-29T18:00:00Z', 7200), // last Sunday
      session('2026-11-26T18:00:00Z', 7200), // last Thursday
    ]
    expect(getPeriodTotals(sessions, now, MADRID)).toEqual({
      todaySeconds: 1500,
      weekSeconds: 6900,
    })
  })

  it('counts Sunday night in the previous week', () => {
    // Monday 30 November, 10:00 in Madrid.
    const now = new Date('2026-11-30T09:00:00Z')
    const sessions = [
      session('2026-11-29T22:30:00Z', 1200), // Sunday 23:30
      session('2026-11-29T23:30:00Z', 900), // Monday 00:30
    ]
    expect(getPeriodTotals(sessions, now, MADRID)).toEqual({
      todaySeconds: 900,
      weekSeconds: 900,
    })
  })

  it('counts a session crossing midnight on the day it started', () => {
    // Sunday 29 November, 23:50 to Monday 00:20 in Madrid.
    const sessions = [session('2026-11-29T22:50:00Z', 1800)]
    expect(
      getPeriodTotals(sessions, new Date('2026-11-29T22:55:00Z'), MADRID),
    ).toEqual({ todaySeconds: 1800, weekSeconds: 1800 })
    expect(
      getPeriodTotals(sessions, new Date('2026-11-30T09:00:00Z'), MADRID),
    ).toEqual({ todaySeconds: 0, weekSeconds: 0 })
  })

  it('ignores sessions after today', () => {
    const now = new Date('2026-11-30T09:00:00Z')
    const sessions = [session('2026-11-30T23:00:00Z', 600)] // 1 December
    expect(getPeriodTotals(sessions, now, MADRID)).toEqual({
      todaySeconds: 0,
      weekSeconds: 0,
    })
  })

  it('splits the weeks around the spring daylight-saving change', () => {
    // Monday 30 March, 10:00 (UTC+2).
    const now = new Date('2026-03-30T08:00:00Z')
    const sessions = [
      session('2026-03-29T21:30:00Z', 600), // Sunday 29, 23:30
      session('2026-03-29T22:15:00Z', 700), // Monday 30, 00:15
    ]
    expect(getPeriodTotals(sessions, now, MADRID)).toEqual({
      todaySeconds: 700,
      weekSeconds: 700,
    })
  })

  it('splits the weeks around the autumn daylight-saving change', () => {
    // Monday 26 October, 10:00 (UTC+1).
    const now = new Date('2026-10-26T09:00:00Z')
    const sessions = [
      session('2026-10-25T22:30:00Z', 600), // Sunday 25, 23:30
      session('2026-10-25T23:10:00Z', 700), // Monday 26, 00:10
      session('2026-10-25T00:30:00Z', 800), // Sunday 25, 02:30 (first one)
    ]
    expect(getPeriodTotals(sessions, now, MADRID)).toEqual({
      todaySeconds: 700,
      weekSeconds: 700,
    })
  })

  it('uses the user time zone', () => {
    // Monday 30 November, 01:00 UTC: Sunday 20:00 in New York.
    const now = new Date('2026-11-30T01:00:00Z')
    const sessions = [
      session('2026-11-29T23:30:00Z', 1500), // Sunday 18:30 in New York
      session('2026-11-23T06:00:00Z', 600), // Monday 23, 01:00 in New York
      session('2026-11-23T04:30:00Z', 900), // Sunday 22, 23:30 in New York
    ]
    expect(getPeriodTotals(sessions, now, NEW_YORK)).toEqual({
      todaySeconds: 1500,
      weekSeconds: 2100,
    })
  })
})
