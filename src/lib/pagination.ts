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

/** Link to a page of the history; the first page has no `page` param. */
export function getHistoryHref(page: number): string {
  const current = normalizePage(page)
  return current === 1 ? '/history' : `/history?page=${current}`
}
