import { Suspense } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { History, SearchX } from 'lucide-react'
import { getFilterSummary } from '@/components/history/get-filter-summary'
import { HistoryFilterBar } from '@/components/history/history-filter-bar'
import { HistoryFilterBarSkeleton } from '@/components/history/history-filter-bar-skeleton'
import { HistoryPagination } from '@/components/history/history-pagination'
import { SessionList } from '@/components/history/session-list'
import { SessionListSkeleton } from '@/components/history/session-list-skeleton'
import { EmptyState } from '@/components/layout/empty-state'
import { PageHeader } from '@/components/layout/page-header'
import { buttonVariants } from '@/components/ui/button'
import { getCategories } from '@/lib/data/categories'
import { getSessions, type SessionPage } from '@/lib/data/sessions'
import { getSettings } from '@/lib/data/settings'
import { getHistoryHref, parsePageParam } from '@/lib/pagination'
import { getDayRangeInstants } from '@/lib/time/day-range'
import { cn } from '@/lib/utils'
import {
  hasHistoryFilters,
  NO_CATEGORY_FILTER,
  parseHistoryFilters,
  resolveCategoryFilter,
  type HistoryFilters,
} from '@/lib/validation/history'

export const metadata: Metadata = {
  title: 'Historial',
}

const ACTION_CLASS = cn(buttonVariants(), 'h-11 px-5')

export default function HistoryPage({ searchParams }: PageProps<'/history'>) {
  // The header is static; the list depends on the URL and the user's data,
  // so `searchParams` is awaited inside the Suspense boundary
  // (Cache Components).
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Historial"
        description="Tus sesiones guardadas, de la más reciente a la más antigua."
      />
      <Suspense
        fallback={
          <div className="flex flex-col gap-6">
            <HistoryFilterBarSkeleton />
            <SessionListSkeleton />
          </div>
        }
      >
        <HistoryContent searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

type HistoryContentProps = Pick<PageProps<'/history'>, 'searchParams'>

async function HistoryContent({ searchParams }: HistoryContentProps) {
  const params = await searchParams
  const parsed = parseHistoryFilters(params)
  // The time zone is needed to turn the filter days into instants.
  const [settings, categories] = await Promise.all([
    getSettings(),
    getCategories(),
  ])
  const filters = resolveCategoryFilter(parsed.filters, categories)
  const { start, end } = getDayRangeInstants(
    filters.from,
    filters.to,
    settings.timezone,
  )
  const result = await getSessions({
    page: parsePageParam(params.page),
    from: start,
    to: end,
    categoryId: toCategoryId(filters.category),
  })
  // Request time (after reading cookies and the URL), used for "Hoy" / "Ayer".
  const now = new Date()
  const isFiltered = hasHistoryFilters(filters)

  if (result.total === 0 && !isFiltered && !parsed.rangeError) {
    return (
      <EmptyState
        icon={History}
        title="Aún no tienes sesiones guardadas"
        description="Cuando termines una sesión de al menos 1 minuto, aparecerá aquí."
        action={
          <Link href="/dashboard" className={ACTION_CLASS}>
            Ir al temporizador
          </Link>
        }
      />
    )
  }

  const filterSummary = getFilterSummary(
    filters,
    categories,
    now,
    settings.timezone,
  )
  // A category dropped by `resolveCategoryFilter` is not shown as selected.
  const values = { ...parsed.values, category: filters.category ?? '' }

  return (
    <div className="flex flex-col gap-6">
      <HistoryFilterBar
        // Remount when the URL values change so the form shows them.
        key={new URLSearchParams(values).toString()}
        categories={categories}
        values={values}
        rangeError={parsed.rangeError}
        isFiltered={isFiltered || parsed.rangeError !== null}
      />
      <HistoryResults
        result={result}
        filters={filters}
        filterSummary={filterSummary}
        now={now}
        timeZone={settings.timezone}
      />
    </div>
  )
}

/** Category filter for the query: `NO_CATEGORY_FILTER` means `null`. */
function toCategoryId(category: string | null): string | null | undefined {
  if (category === null) return undefined
  return category === NO_CATEGORY_FILTER ? null : category
}

type HistoryResultsProps = {
  result: SessionPage
  filters: HistoryFilters
  filterSummary: string | null
  now: Date
  timeZone: string
}

function HistoryResults({
  result,
  filters,
  filterSummary,
  now,
  timeZone,
}: HistoryResultsProps) {
  if (result.total === 0) {
    return (
      <EmptyState
        icon={SearchX}
        title="No hay sesiones con estos filtros"
        description={
          filterSummary
            ? `Filtros: ${filterSummary}. Prueba con otras fechas u otra categoría.`
            : 'Prueba con otras fechas u otra categoría.'
        }
        action={
          <Link href="/history" className={ACTION_CLASS}>
            Quitar filtros
          </Link>
        }
      />
    )
  }

  if (result.sessions.length === 0) {
    return (
      <EmptyState
        icon={History}
        title="Esta página no tiene sesiones"
        description="Puede que hayas borrado sesiones desde otra pestaña."
        action={
          <Link
            href={getHistoryHref(result.pageCount, filters)}
            className={ACTION_CLASS}
          >
            Ir a la última página
          </Link>
        }
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <SessionList
        sessions={result.sessions}
        total={result.total}
        page={result.page}
        now={now}
        timeZone={timeZone}
        filters={filters}
        filterSummary={filterSummary}
      />
      <HistoryPagination
        page={result.page}
        pageCount={result.pageCount}
        filters={filters}
      />
    </div>
  )
}
