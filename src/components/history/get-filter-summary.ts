import { NO_CATEGORY_LABEL } from '@/lib/categories'
import type { Category } from '@/lib/data/categories'
import { formatDayRangePhrase } from '@/lib/time/day-range'
import {
  NO_CATEGORY_FILTER,
  type HistoryFilters,
} from '@/lib/validation/history'

/**
 * Short text of the applied filters, e.g. "del 1 al 15 de noviembre ·
 * Lectura" or "Sin categoría"; `null` when nothing is filtered.
 */
export function getFilterSummary(
  filters: HistoryFilters,
  categories: Category[],
  now: Date,
  timeZone: string,
): string | null {
  const range = formatDayRangePhrase(filters.from, filters.to, now, timeZone)
  const category =
    filters.category === NO_CATEGORY_FILTER
      ? NO_CATEGORY_LABEL
      : (categories.find(({ id }) => id === filters.category)?.name ?? null)
  const parts = [range, category].filter((part) => part !== null)
  return parts.length > 0 ? parts.join(' · ') : null
}
