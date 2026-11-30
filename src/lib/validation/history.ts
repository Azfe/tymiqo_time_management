import { z } from 'zod'

/** `category` URL value that selects the sessions without a category. */
export const NO_CATEGORY_FILTER = 'none'

/**
 * Earliest accepted day. `Date` maps years 0–99 to 1900–1999, so older
 * dates are rejected instead of silently becoming another year.
 */
const MIN_FILTER_DAY = '1970-01-01'

export const INVALID_DAY_MESSAGE = 'Elige una fecha válida'
export const DAY_RANGE_MESSAGE =
  'La fecha de inicio no puede ser posterior a la de fin'

/** Active history filters (RF-15). `null` means "not filtered". */
export type HistoryFilters = {
  /** First calendar day (`yyyy-MM-dd`, user's time zone), inclusive. */
  from: string | null
  /** Last calendar day (`yyyy-MM-dd`, user's time zone), inclusive. */
  to: string | null
  /** A category uuid or `NO_CATEGORY_FILTER` ("Sin categoría"). */
  category: string | null
}

export const NO_HISTORY_FILTERS: HistoryFilters = {
  from: null,
  to: null,
  category: null,
}

/** An empty field means "not filtered". */
const emptyField = z.literal('').transform(() => null)

const dayField = z.union([
  emptyField,
  z.iso
    .date({ error: INVALID_DAY_MESSAGE })
    .refine((day) => day >= MIN_FILTER_DAY, { error: INVALID_DAY_MESSAGE }),
])

const categoryField = z.union([
  emptyField,
  z.literal(NO_CATEGORY_FILTER),
  z.uuid({ error: 'Elige una categoría de la lista' }),
])

/**
 * History filter form, shared by the filter bar and the server-side parsing
 * of the URL. Empty fields mean "all"; `from` may not be after `to`
 * (`yyyy-MM-dd` strings compare in calendar order).
 */
export const historyFiltersSchema = z
  .object({
    from: dayField,
    to: dayField,
    category: categoryField,
  })
  .superRefine(({ from, to }, ctx) => {
    if (from && to && from > to) {
      ctx.addIssue({ code: 'custom', path: ['to'], message: DAY_RANGE_MESSAGE })
    }
  })

export type HistoryFiltersInput = z.input<typeof historyFiltersSchema>
export type HistoryFiltersData = z.output<typeof historyFiltersSchema>

type SearchParamValue = string | string[] | undefined

export type ParsedHistoryFilters = {
  /** Filters to apply to the query. */
  filters: HistoryFilters
  /** Values to prefill the form with (valid values, even if not applied). */
  values: HistoryFiltersInput
  /** Set when `from` is after `to`; the date range is then not applied. */
  rangeError: string | null
}

/** A single valid value of a field; anything else counts as empty. */
function parseField<T>(
  schema: z.ZodType<T | null, string>,
  value: SearchParamValue,
): T | null {
  if (typeof value !== 'string') return null
  const result = schema.safeParse(value)
  return result.success ? result.data : null
}

/**
 * Reads the history filters from the URL search params. Each invalid or
 * repeated param is ignored on its own (only reachable by editing the URL).
 * A reversed range keeps both days in the form with an error, and only the
 * category filter is applied.
 */
export function parseHistoryFilters(params: {
  from?: SearchParamValue
  to?: SearchParamValue
  category?: SearchParamValue
}): ParsedHistoryFilters {
  const from = parseField(dayField, params.from)
  const to = parseField(dayField, params.to)
  const category = parseField(categoryField, params.category)
  const values = { from: from ?? '', to: to ?? '', category: category ?? '' }

  if (from && to && from > to) {
    return {
      filters: { from: null, to: null, category },
      values,
      rangeError: DAY_RANGE_MESSAGE,
    }
  }
  return { filters: { from, to, category }, values, rangeError: null }
}

/** Whether any filter is applied. */
export function hasHistoryFilters(filters: HistoryFilters): boolean {
  return Boolean(filters.from || filters.to || filters.category)
}

/**
 * Drops a category filter that is not one of the user's categories
 * (deleted elsewhere, or another user's id): it is treated as "all".
 */
export function resolveCategoryFilter(
  filters: HistoryFilters,
  categories: ReadonlyArray<{ id: string }>,
): HistoryFilters {
  const { category } = filters
  if (
    category === null ||
    category === NO_CATEGORY_FILTER ||
    categories.some(({ id }) => id === category)
  ) {
    return filters
  }
  return { ...filters, category: null }
}
