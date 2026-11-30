import { describe, expect, it } from 'vitest'
import { formatDayRangePhrase, getDayRangeInstants } from '@/lib/time/day-range'

const MADRID = 'Europe/Madrid'
const NEW_YORK = 'America/New_York'

function iso(date: Date | null): string | null {
  return date ? date.toISOString() : null
}

function range(from: string | null, to: string | null, timeZone: string) {
  const { start, end } = getDayRangeInstants(from, to, timeZone)
  return { start: iso(start), end: iso(end) }
}

describe('getDayRangeInstants', () => {
  it('covers a single day in Madrid (winter, UTC+1)', () => {
    expect(range('2026-11-15', '2026-11-15', MADRID)).toEqual({
      start: '2026-11-14T23:00:00.000Z',
      end: '2026-11-15T23:00:00.000Z',
    })
  })

  it('covers several days in Madrid (summer, UTC+2)', () => {
    expect(range('2026-07-01', '2026-07-15', MADRID)).toEqual({
      start: '2026-06-30T22:00:00.000Z',
      end: '2026-07-15T22:00:00.000Z',
    })
  })

  it('covers the 23-hour day of the last Sunday of March', () => {
    expect(range('2026-03-29', '2026-03-29', MADRID)).toEqual({
      start: '2026-03-28T23:00:00.000Z',
      end: '2026-03-29T22:00:00.000Z',
    })
  })

  it('covers the 25-hour day of the last Sunday of October', () => {
    expect(range('2026-10-25', '2026-10-25', MADRID)).toEqual({
      start: '2026-10-24T22:00:00.000Z',
      end: '2026-10-25T23:00:00.000Z',
    })
  })

  it('uses midnight UTC in UTC', () => {
    expect(range('2026-11-01', '2026-11-30', 'UTC')).toEqual({
      start: '2026-11-01T00:00:00.000Z',
      end: '2026-12-01T00:00:00.000Z',
    })
  })

  it('uses the New York offset, across its DST change', () => {
    // DST ends on Sunday 1 November 2026: UTC-4 before, UTC-5 after.
    expect(range('2026-10-31', '2026-11-01', NEW_YORK)).toEqual({
      start: '2026-10-31T04:00:00.000Z',
      end: '2026-11-02T05:00:00.000Z',
    })
  })

  it('starts the day at 01:00 when local midnight does not exist', () => {
    // Santiago skips from 00:00 to 01:00 on Sunday 6 September 2026.
    expect(range('2026-09-05', '2026-09-06', 'America/Santiago')).toEqual({
      start: '2026-09-05T04:00:00.000Z',
      end: '2026-09-07T03:00:00.000Z',
    })
    expect(range('2026-09-06', null, 'America/Santiago').start).toBe(
      '2026-09-06T04:00:00.000Z',
    )
  })

  it('crosses month and year boundaries', () => {
    expect(range('2025-12-31', '2025-12-31', MADRID)).toEqual({
      start: '2025-12-30T23:00:00.000Z',
      end: '2025-12-31T23:00:00.000Z',
    })
  })

  it('leaves a missing bound open', () => {
    expect(range('2026-11-15', null, MADRID)).toEqual({
      start: '2026-11-14T23:00:00.000Z',
      end: null,
    })
    expect(range(null, '2026-11-15', MADRID)).toEqual({
      start: null,
      end: '2026-11-15T23:00:00.000Z',
    })
    expect(range(null, null, MADRID)).toEqual({ start: null, end: null })
  })
})

describe('formatDayRangePhrase', () => {
  const now = new Date('2026-11-30T10:00:00Z')

  it.each<[string | null, string | null, string | null]>([
    ['2026-11-01', '2026-11-15', 'del 1 al 15 de noviembre'],
    ['2026-11-05', '2026-11-05', 'del 5 de noviembre'],
    ['2026-10-28', '2026-11-03', 'del 28 de octubre al 3 de noviembre'],
    [
      '2025-12-28',
      '2026-01-03',
      'del 28 de diciembre de 2025 al 3 de enero de 2026',
    ],
    ['2025-03-01', '2025-03-10', 'del 1 al 10 de marzo de 2025'],
    ['2025-02-27', '2025-03-02', 'del 27 de febrero al 2 de marzo de 2025'],
    ['2026-11-01', null, 'desde el 1 de noviembre'],
    ['2025-11-01', null, 'desde el 1 de noviembre de 2025'],
    [null, '2026-11-15', 'hasta el 15 de noviembre'],
    [null, '2027-01-15', 'hasta el 15 de enero de 2027'],
    [null, null, null],
  ])('%s – %s reads %j', (from, to, expected) => {
    expect(formatDayRangePhrase(from, to, now, MADRID)).toBe(expected)
  })

  it('uses the current year of the time zone', () => {
    // 31 Dec 23:30 UTC is already 1 January 2027 in Madrid.
    const newYear = new Date('2026-12-31T23:30:00Z')
    expect(formatDayRangePhrase('2027-01-01', null, newYear, MADRID)).toBe(
      'desde el 1 de enero',
    )
    expect(formatDayRangePhrase('2027-01-01', null, newYear, 'UTC')).toBe(
      'desde el 1 de enero de 2027',
    )
  })
})
