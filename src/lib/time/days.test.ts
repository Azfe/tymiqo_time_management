import { describe, expect, it } from 'vitest'
import {
  addDaysToKey,
  formatDayHeading,
  formatDayLabel,
  formatDayPhrase,
  formatTimeOfDay,
  formatWeekdayLong,
  formatWeekdayShort,
  getDayKey,
  groupByDay,
} from '@/lib/time/days'

const MADRID = 'Europe/Madrid'

describe('getDayKey', () => {
  it.each([
    // 00:30 in Madrid (UTC+1) is still the previous day in UTC.
    ['2026-11-29T23:30:00Z', MADRID, '2026-11-30'],
    ['2026-11-29T23:30:00Z', 'UTC', '2026-11-29'],
    ['2026-11-30T22:59:59Z', MADRID, '2026-11-30'],
    ['2026-11-30T23:00:00Z', MADRID, '2026-12-01'],
    ['2026-11-30T03:00:00Z', 'America/New_York', '2026-11-29'],
    // 23-hour day (last Sunday of March): the next day starts at 22:00 UTC.
    ['2026-03-29T21:59:59Z', MADRID, '2026-03-29'],
    ['2026-03-29T22:00:00Z', MADRID, '2026-03-30'],
    // 25-hour day (last Sunday of October): the next day starts at 23:00 UTC.
    ['2026-10-25T22:59:59Z', MADRID, '2026-10-25'],
    ['2026-10-25T23:00:00Z', MADRID, '2026-10-26'],
    ['2026-11-30T10:00:00+01:00', MADRID, '2026-11-30'],
  ])('%s in %s is %s', (instant, timeZone, expected) => {
    expect(getDayKey(instant, timeZone)).toBe(expected)
  })

  it('accepts Date objects', () => {
    expect(getDayKey(new Date('2026-11-29T23:30:00Z'), MADRID)).toBe(
      '2026-11-30',
    )
  })
})

describe('addDaysToKey', () => {
  it.each([
    ['2026-11-30', 1, '2026-12-01'],
    ['2026-11-30', -1, '2026-11-29'],
    ['2026-11-30', 0, '2026-11-30'],
    ['2026-12-31', 1, '2027-01-01'],
    ['2028-03-01', -1, '2028-02-29'],
    // Across the 23-hour and 25-hour days in Madrid.
    ['2026-03-30', -1, '2026-03-29'],
    ['2026-03-29', 1, '2026-03-30'],
    ['2026-10-26', -1, '2026-10-25'],
    ['2026-11-30', -365, '2025-11-30'],
  ])('%s moved by %i days is %s', (dayKey, amount, expected) => {
    expect(addDaysToKey(dayKey, amount)).toBe(expected)
  })
})

describe('formatTimeOfDay', () => {
  it.each([
    ['2026-11-30T09:05:00Z', MADRID, '10:05'],
    ['2026-11-30T09:05:00Z', 'UTC', '09:05'],
    ['2026-11-30T23:59:00Z', MADRID, '00:59'],
    ['2026-06-15T12:00:00Z', MADRID, '14:00'],
    // Clocks jump from 02:00 to 03:00.
    ['2026-03-29T01:30:00Z', MADRID, '03:30'],
    // 02:30 happens twice when clocks go back.
    ['2026-10-25T00:30:00Z', MADRID, '02:30'],
    ['2026-10-25T01:30:00Z', MADRID, '02:30'],
  ])('%s in %s is %s', (instant, timeZone, expected) => {
    expect(formatTimeOfDay(instant, timeZone)).toBe(expected)
  })
})

describe('groupByDay', () => {
  const session = (id: string, startedAt: string) => ({ id, startedAt })

  it('returns no groups for no items', () => {
    expect(groupByDay([], MADRID)).toEqual([])
  })

  it('groups newest-first items by day, keeping their order', () => {
    const items = [
      session('a', '2026-11-30T18:00:00Z'),
      session('b', '2026-11-30T08:00:00Z'),
      session('c', '2026-11-28T10:00:00Z'),
    ]
    expect(groupByDay(items, MADRID)).toEqual([
      { day: '2026-11-30', items: [items[0], items[1]] },
      { day: '2026-11-28', items: [items[2]] },
    ])
  })

  it('uses the time zone for sessions around midnight', () => {
    const items = [
      session('late', '2026-11-29T23:30:00Z'),
      session('evening', '2026-11-29T22:30:00Z'),
    ]
    expect(groupByDay(items, MADRID)).toEqual([
      { day: '2026-11-30', items: [items[0]] },
      { day: '2026-11-29', items: [items[1]] },
    ])
    expect(groupByDay(items, 'UTC')).toEqual([
      { day: '2026-11-29', items: [items[0], items[1]] },
    ])
  })

  it('handles days with a daylight-saving change', () => {
    const items = [
      session('next-day', '2026-10-25T23:00:00Z'),
      session('late', '2026-10-25T22:30:00Z'),
      session('early', '2026-10-24T22:00:00Z'),
      session('spring', '2026-03-29T21:30:00Z'),
    ]
    expect(groupByDay(items, MADRID)).toEqual([
      { day: '2026-10-26', items: [items[0]] },
      { day: '2026-10-25', items: [items[1], items[2]] },
      { day: '2026-03-29', items: [items[3]] },
    ])
  })

  it('keeps a day together even when its items are not contiguous', () => {
    const items = [
      session('a', '2026-11-30T10:00:00Z'),
      session('b', '2026-11-29T10:00:00Z'),
      session('c', '2026-11-30T09:00:00Z'),
    ]
    expect(groupByDay(items, MADRID)).toEqual([
      { day: '2026-11-30', items: [items[0], items[2]] },
      { day: '2026-11-29', items: [items[1]] },
    ])
  })
})

describe('formatDayLabel', () => {
  const now = new Date('2026-11-30T10:00:00Z')

  it.each([
    ['2026-11-30', 'hoy'],
    ['2026-11-29', 'ayer'],
    ['2026-11-24', 'martes, 24 de noviembre'],
    ['2026-01-01', 'jueves, 1 de enero'],
    ['2025-12-30', 'martes, 30 de diciembre de 2025'],
  ])('labels %s as "%s"', (dayKey, expected) => {
    expect(formatDayLabel(dayKey, now, MADRID)).toBe(expected)
  })

  it('uses the time zone to know which day is today', () => {
    // 00:30 on 1 December in Madrid, still 30 November in UTC.
    const nearMidnight = new Date('2026-11-30T23:30:00Z')
    expect(formatDayLabel('2026-12-01', nearMidnight, MADRID)).toBe('hoy')
    expect(formatDayLabel('2026-11-30', nearMidnight, MADRID)).toBe('ayer')
    expect(formatDayLabel('2026-11-30', nearMidnight, 'UTC')).toBe('hoy')
  })

  it('finds yesterday across a daylight-saving change', () => {
    const afterSpring = new Date('2026-03-29T22:30:00Z') // 30 March, 00:30
    expect(formatDayLabel('2026-03-29', afterSpring, MADRID)).toBe('ayer')
    const afterAutumn = new Date('2026-10-25T23:30:00Z') // 26 October, 00:30
    expect(formatDayLabel('2026-10-25', afterAutumn, MADRID)).toBe('ayer')
  })

  it('finds yesterday across the new year', () => {
    const newYear = new Date('2025-12-31T23:30:00Z') // 1 January, 00:30
    expect(formatDayLabel('2026-01-01', newYear, MADRID)).toBe('hoy')
    expect(formatDayLabel('2025-12-31', newYear, MADRID)).toBe('ayer')
    expect(formatDayLabel('2025-12-30', newYear, MADRID)).toBe(
      'martes, 30 de diciembre de 2025',
    )
  })
})

describe('formatDayHeading', () => {
  const now = new Date('2026-11-30T10:00:00Z')

  it.each([
    ['2026-11-30', 'Hoy'],
    ['2026-11-29', 'Ayer'],
    ['2026-11-24', 'Martes, 24 de noviembre'],
  ])('capitalises %s as "%s"', (dayKey, expected) => {
    expect(formatDayHeading(dayKey, now, MADRID)).toBe(expected)
  })
})

describe('formatDayPhrase', () => {
  const now = new Date('2026-11-30T10:00:00Z')

  it.each([
    ['2026-11-30', 'de hoy'],
    ['2026-11-29', 'de ayer'],
    ['2026-11-24', 'del martes, 24 de noviembre'],
  ])('phrases %s as "%s"', (dayKey, expected) => {
    expect(formatDayPhrase(dayKey, now, MADRID)).toBe(expected)
  })
})

describe('formatWeekdayShort', () => {
  // Monday 30 November 2026, 10:00 in Madrid.
  const now = new Date('2026-11-30T09:00:00Z')

  it.each([
    ['2026-11-30', 'Hoy'],
    ['2026-11-29', 'dom'],
    ['2026-11-28', 'sáb'],
    ['2026-11-25', 'mié'],
    ['2026-11-24', 'mar'],
    ['2026-11-23', 'lun'],
  ])('labels %s as "%s"', (dayKey, expected) => {
    expect(formatWeekdayShort(dayKey, now, MADRID)).toBe(expected)
  })

  it('finds today in the given time zone', () => {
    // 22:00 on Sunday 29 November in New York.
    const lateSunday = new Date('2026-11-30T03:00:00Z')
    expect(
      formatWeekdayShort('2026-11-29', lateSunday, 'America/New_York'),
    ).toBe('Hoy')
    expect(
      formatWeekdayShort('2026-11-30', lateSunday, 'America/New_York'),
    ).toBe('lun')
  })
})

describe('formatWeekdayLong', () => {
  const now = new Date('2026-11-30T09:00:00Z')

  it.each([
    ['2026-11-30', 'Hoy'],
    ['2026-11-29', 'Domingo 29'],
    ['2026-11-24', 'Martes 24'],
    ['2026-11-01', 'Domingo 1'],
  ])('labels %s as "%s"', (dayKey, expected) => {
    expect(formatWeekdayLong(dayKey, now, MADRID)).toBe(expected)
  })

  it('keeps the weekday on a 23-hour day', () => {
    const now = new Date('2026-03-31T10:00:00Z')
    expect(formatWeekdayLong('2026-03-29', now, MADRID)).toBe('Domingo 29')
  })
})
