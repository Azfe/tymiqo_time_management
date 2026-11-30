import {
  NO_HISTORY_FILTERS,
  type HistoryFilters,
} from '@/lib/validation/history'

/**
 * Reads a 1-based page number from a URL search param. Anything that is not
 * a whole number ≥ 1 (missing, "abc", "0", "-2", "1.5", repeated params…)
 * falls back to the first page.
 */
export function parsePageParam(value: string | string[] | undefined): number {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return 1
  return normalizePage(Number(value))
}

/** Clamps a page number to a safe whole number ≥ 1. */
export function normalizePage(page: number): number {
  return Number.isSafeInteger(page) && page >= 1 ? page : 1
}

/** Number of pages for `total` items; an empty list still has one page. */
export function getPageCount(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize))
}

/** Inclusive row range of a page, as expected by Supabase `.range()`. */
export function getPageRange(
  page: number,
  pageSize: number,
): { from: number; to: number } {
  const from = (normalizePage(page) - 1) * pageSize
  return { from, to: from + pageSize - 1 }
}

/**
 * Link to a page of the history with the active filters. Empty filters and
 * the first page are left out, so `/history` is the unfiltered first page.
 */
export function getHistoryHref(
  page: number,
  filters: HistoryFilters = NO_HISTORY_FILTERS,
): string {
  const params = new URLSearchParams()
  if (filters.from) params.set('from', filters.from)
  if (filters.to) params.set('to', filters.to)
  if (filters.category) params.set('category', filters.category)
  const current = normalizePage(page)
  if (current > 1) params.set('page', String(current))
  const query = params.toString()
  return query ? `/history?${query}` : '/history'
}
