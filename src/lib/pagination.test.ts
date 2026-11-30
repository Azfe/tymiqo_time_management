import { describe, expect, it } from 'vitest'
import {
  getHistoryHref,
  getPageCount,
  getPageRange,
  normalizePage,
  parsePageParam,
} from '@/lib/pagination'
import {
  NO_HISTORY_FILTERS,
  type HistoryFilters,
} from '@/lib/validation/history'

const CATEGORY_ID = '6f1c2d3e-4b5a-4c7d-8e9f-0a1b2c3d4e5f'

describe('parsePageParam', () => {
  it.each<[string | string[] | undefined, number]>([
    [undefined, 1],
    ['', 1],
    ['1', 1],
    ['2', 2],
    ['007', 7],
    ['0', 1],
    ['-2', 1],
    ['1.5', 1],
    ['abc', 1],
    ['2abc', 1],
    [' 2', 1],
    ['99999999999999999999', 1],
    [['2', '3'], 1],
  ])('reads %j as page %d', (value, expected) => {
    expect(parsePageParam(value)).toBe(expected)
  })
})

describe('normalizePage', () => {
  it.each([
    [1, 1],
    [5, 5],
    [0, 1],
    [-1, 1],
    [2.5, 1],
    [Number.NaN, 1],
    [Number.POSITIVE_INFINITY, 1],
  ])('normalizes %d to %d', (page, expected) => {
    expect(normalizePage(page)).toBe(expected)
  })
})

describe('getPageCount', () => {
  it.each([
    [0, 1],
    [1, 1],
    [20, 1],
    [21, 2],
    [40, 2],
    [101, 6],
  ])('%d items make %d pages of 20', (total, expected) => {
    expect(getPageCount(total, 20)).toBe(expected)
  })
})

describe('getPageRange', () => {
  it.each([
    [1, { from: 0, to: 19 }],
    [2, { from: 20, to: 39 }],
    [5, { from: 80, to: 99 }],
    [0, { from: 0, to: 19 }],
  ])('page %d covers %j', (page, expected) => {
    expect(getPageRange(page, 20)).toEqual(expected)
  })
})

describe('getHistoryHref', () => {
  it.each([
    [1, '/history'],
    [2, '/history?page=2'],
    [0, '/history'],
    [-3, '/history'],
  ])('links page %d to %s', (page, expected) => {
    expect(getHistoryHref(page)).toBe(expected)
  })

  it.each<[number, HistoryFilters, string]>([
    [
      1,
      { from: '2026-11-01', to: '2026-11-15', category: CATEGORY_ID },
      `/history?from=2026-11-01&to=2026-11-15&category=${CATEGORY_ID}`,
    ],
    [
      3,
      { from: '2026-11-01', to: null, category: null },
      '/history?from=2026-11-01&page=3',
    ],
    [
      2,
      { from: null, to: null, category: 'none' },
      '/history?category=none&page=2',
    ],
    [1, NO_HISTORY_FILTERS, '/history'],
    [2, NO_HISTORY_FILTERS, '/history?page=2'],
  ])('links page %d with %j to %s', (page, filters, expected) => {
    expect(getHistoryHref(page, filters)).toBe(expected)
  })
})
