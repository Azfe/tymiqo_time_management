import { describe, expect, it } from 'vitest'
import {
  getCategorySplit,
  type SplitCategory,
  type SplitSession,
} from '@/lib/time/category-split'

const MADRID = 'Europe/Madrid'
const RANGE = { from: '2026-11-01', to: '2026-11-30' }

const study: SplitCategory = { id: 'study', name: 'Estudio' }
const work: SplitCategory = { id: 'work', name: 'Trabajo' }
const reading: SplitCategory = { id: 'reading', name: 'Lectura' }

function session(
  category: SplitCategory | null,
  durationSeconds: number,
  startedAt = '2026-11-30T09:00:00Z',
): SplitSession<SplitCategory> {
  return { startedAt, durationSeconds, category }
}

function percents(shares: { percent: number }[]): number[] {
  return shares.map((share) => share.percent)
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

describe('getCategorySplit', () => {
  it('returns an empty list without sessions', () => {
    expect(getCategorySplit([], RANGE, MADRID)).toEqual([])
  })

  it('returns an empty list when no session is inside the range', () => {
    const sessions = [session(study, 3600, '2026-10-31T12:00:00Z')]
    expect(getCategorySplit(sessions, RANGE, MADRID)).toEqual([])
  })

  it('groups seconds by category, most time first', () => {
    const sessions = [
      session(study, 1800),
      session(work, 3600),
      session(study, 900),
      session(work, 1800),
    ]
    expect(getCategorySplit(sessions, RANGE, MADRID)).toEqual([
      { category: work, seconds: 5400, percent: 67 },
      { category: study, seconds: 2700, percent: 33 },
    ])
  })

  it('groups sessions without a category under null', () => {
    const sessions = [
      session(null, 1800),
      session(study, 5400),
      session(null, 1800),
    ]
    expect(getCategorySplit(sessions, RANGE, MADRID)).toEqual([
      { category: study, seconds: 5400, percent: 60 },
      { category: null, seconds: 3600, percent: 40 },
    ])
  })

  it('gives 100 % to a single category', () => {
    expect(getCategorySplit([session(null, 60)], RANGE, MADRID)).toEqual([
      { category: null, seconds: 60, percent: 100 },
    ])
  })

  it('breaks ties by name and puts "no category" last', () => {
    const sessions = [
      session(null, 600),
      session(work, 600),
      session(reading, 600),
      session(study, 600),
    ]
    expect(
      getCategorySplit(sessions, RANGE, MADRID).map((share) => share.category),
    ).toEqual([study, reading, work, null])
  })

  it('makes three equal thirds add up to 100', () => {
    const sessions = [
      session(study, 600),
      session(work, 600),
      session(null, 600),
    ]
    const result = percents(getCategorySplit(sessions, RANGE, MADRID))
    expect(result).toEqual([34, 33, 33])
    expect(sum(result)).toBe(100)
  })

  it('gives the leftover points to the largest remainders', () => {
    // 1/7, 2/7 and 4/7: 14.29, 28.57 and 57.14 → 14, 29 and 57.
    const sessions = [
      session(study, 600),
      session(work, 1200),
      session(null, 2400),
    ]
    expect(percents(getCategorySplit(sessions, RANGE, MADRID))).toEqual([
      57, 29, 14,
    ])
  })

  it('adds up to 100 with many small shares', () => {
    const categories = Array.from({ length: 7 }, (_, index) => ({
      id: `c${index}`,
      name: `Categoría ${index}`,
    }))
    const sessions = categories.map((category, index) =>
      session(category, 60 + index * 7),
    )
    expect(sum(percents(getCategorySplit(sessions, RANGE, MADRID)))).toBe(100)
  })

  it('uses the day of started_at in the time zone for the range edges', () => {
    const sessions = [
      // 1 November 00:30 in Madrid (still 31 October in UTC): inside.
      session(study, 600, '2026-10-31T23:30:00Z'),
      // 31 October 23:30 in Madrid: outside.
      session(work, 600, '2026-10-31T22:30:00Z'),
      // 30 November 23:30 in Madrid: inside.
      session(study, 600, '2026-11-30T22:30:00Z'),
      // 1 December 00:30 in Madrid: outside.
      session(work, 600, '2026-11-30T23:30:00Z'),
    ]
    expect(getCategorySplit(sessions, RANGE, MADRID)).toEqual([
      { category: study, seconds: 1200, percent: 100 },
    ])
  })

  it('counts sessions on a 25-hour day in that day', () => {
    // 25 October: 23:30 local time is 22:30 UTC (UTC+1 after the change).
    const range = { from: '2026-10-25', to: '2026-10-25' }
    const sessions = [
      session(study, 600, '2026-10-24T22:30:00Z'),
      session(study, 600, '2026-10-25T22:30:00Z'),
      session(work, 600, '2026-10-25T23:30:00Z'),
    ]
    expect(getCategorySplit(sessions, range, MADRID)).toEqual([
      { category: study, seconds: 1200, percent: 100 },
    ])
  })

  it('ignores sessions without time', () => {
    const sessions = [session(study, 0), session(work, 600)]
    expect(getCategorySplit(sessions, RANGE, MADRID)).toEqual([
      { category: work, seconds: 600, percent: 100 },
    ])
  })
})
