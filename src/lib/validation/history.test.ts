import { describe, expect, it } from 'vitest'
import {
  DAY_RANGE_MESSAGE,
  hasHistoryFilters,
  historyFiltersSchema,
  INVALID_DAY_MESSAGE,
  NO_CATEGORY_FILTER,
  NO_HISTORY_FILTERS,
  parseHistoryFilters,
  resolveCategoryFilter,
} from '@/lib/validation/history'

const CATEGORY_ID = '6f1c2d3e-4b5a-4c7d-8e9f-0a1b2c3d4e5f'
const OTHER_ID = '0a1b2c3d-4e5f-4a7b-8c9d-0e1f2a3b4c5d'

describe('historyFiltersSchema', () => {
  it('turns empty fields into null', () => {
    expect(
      historyFiltersSchema.parse({ from: '', to: '', category: '' }),
    ).toEqual(NO_HISTORY_FILTERS)
  })

  it('accepts a full range and a category', () => {
    expect(
      historyFiltersSchema.parse({
        from: '2026-11-01',
        to: '2026-11-15',
        category: CATEGORY_ID,
      }),
    ).toEqual({ from: '2026-11-01', to: '2026-11-15', category: CATEGORY_ID })
  })

  it('accepts a single-day range and "Sin categoría"', () => {
    expect(
      historyFiltersSchema.parse({
        from: '2026-11-05',
        to: '2026-11-05',
        category: NO_CATEGORY_FILTER,
      }),
    ).toEqual({ from: '2026-11-05', to: '2026-11-05', category: 'none' })
  })

  it('rejects a start after the end on the "to" field', () => {
    const result = historyFiltersSchema.safeParse({
      from: '2026-11-16',
      to: '2026-11-15',
      category: '',
    })
    expect(result.success).toBe(false)
    expect(result.error?.issues).toEqual([
      expect.objectContaining({ path: ['to'], message: DAY_RANGE_MESSAGE }),
    ])
  })

  it.each(['2026-02-30', '2026-13-01', '15/11/2026', '0099-01-01', 'abc'])(
    'rejects the day %j',
    (day) => {
      const result = historyFiltersSchema.safeParse({
        from: day,
        to: '',
        category: '',
      })
      expect(result.success).toBe(false)
      expect(result.error?.issues[0]).toMatchObject({
        path: ['from'],
        message: INVALID_DAY_MESSAGE,
      })
    },
  )

  it.each(['abc', 'all', '123'])('rejects the category %j', (category) => {
    const result = historyFiltersSchema.safeParse({
      from: '',
      to: '',
      category,
    })
    expect(result.success).toBe(false)
  })
})

describe('parseHistoryFilters', () => {
  it('returns no filters for empty params', () => {
    expect(parseHistoryFilters({})).toEqual({
      filters: NO_HISTORY_FILTERS,
      values: { from: '', to: '', category: '' },
      rangeError: null,
    })
  })

  it('reads combined filters', () => {
    expect(
      parseHistoryFilters({
        from: '2026-11-01',
        to: '2026-11-15',
        category: CATEGORY_ID,
      }),
    ).toEqual({
      filters: { from: '2026-11-01', to: '2026-11-15', category: CATEGORY_ID },
      values: { from: '2026-11-01', to: '2026-11-15', category: CATEGORY_ID },
      rangeError: null,
    })
  })

  it('treats empty params from a GET form as absent', () => {
    expect(
      parseHistoryFilters({ from: '', to: '2026-11-15', category: '' }).filters,
    ).toEqual({ from: null, to: '2026-11-15', category: null })
  })

  it('ignores each invalid or repeated param on its own', () => {
    expect(
      parseHistoryFilters({
        from: '2026-02-30',
        to: ['2026-11-15', '2026-11-16'],
        category: NO_CATEGORY_FILTER,
      }),
    ).toEqual({
      filters: { from: null, to: null, category: 'none' },
      values: { from: '', to: '', category: 'none' },
      rangeError: null,
    })
    expect(
      parseHistoryFilters({ from: '2026-11-01', category: 'not-a-uuid' })
        .filters,
    ).toEqual({ from: '2026-11-01', to: null, category: null })
  })

  it('keeps a reversed range in the form but does not apply it', () => {
    expect(
      parseHistoryFilters({
        from: '2026-11-16',
        to: '2026-11-15',
        category: CATEGORY_ID,
      }),
    ).toEqual({
      filters: { from: null, to: null, category: CATEGORY_ID },
      values: { from: '2026-11-16', to: '2026-11-15', category: CATEGORY_ID },
      rangeError: DAY_RANGE_MESSAGE,
    })
  })
})

describe('hasHistoryFilters', () => {
  it.each([
    [NO_HISTORY_FILTERS, false],
    [{ ...NO_HISTORY_FILTERS, from: '2026-11-01' }, true],
    [{ ...NO_HISTORY_FILTERS, to: '2026-11-01' }, true],
    [{ ...NO_HISTORY_FILTERS, category: 'none' }, true],
  ])('%j → %s', (filters, expected) => {
    expect(hasHistoryFilters(filters)).toBe(expected)
  })
})

describe('resolveCategoryFilter', () => {
  const categories = [{ id: CATEGORY_ID }]
  const base = { from: '2026-11-01', to: null }

  it('keeps one of the user categories', () => {
    const filters = { ...base, category: CATEGORY_ID }
    expect(resolveCategoryFilter(filters, categories)).toEqual(filters)
  })

  it('keeps "Sin categoría" and "all"', () => {
    for (const category of [NO_CATEGORY_FILTER, null]) {
      const filters = { ...base, category }
      expect(resolveCategoryFilter(filters, categories)).toEqual(filters)
    }
  })

  it('drops an unknown category but keeps the dates', () => {
    expect(
      resolveCategoryFilter({ ...base, category: OTHER_ID }, categories),
    ).toEqual({ ...base, category: null })
    expect(
      resolveCategoryFilter({ ...base, category: CATEGORY_ID }, []),
    ).toEqual({ ...base, category: null })
  })
})
