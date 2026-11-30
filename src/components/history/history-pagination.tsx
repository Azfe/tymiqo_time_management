import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { getHistoryHref } from '@/lib/pagination'
import { cn } from '@/lib/utils'
import type { HistoryFilters } from '@/lib/validation/history'

const LINK_CLASS = cn(buttonVariants({ variant: 'outline' }), 'h-11 px-4')

type HistoryPaginationProps = {
  page: number
  pageCount: number
  /** Active filters, kept in the page links. */
  filters: HistoryFilters
}

/** "Anterior" / "Siguiente" links; hidden when everything fits on one page. */
export function HistoryPagination({
  page,
  pageCount,
  filters,
}: HistoryPaginationProps) {
  if (pageCount <= 1) return null

  return (
    <nav
      aria-label="Páginas del historial"
      className="grid grid-cols-[1fr_auto_1fr] items-center gap-3"
    >
      <div>
        {page > 1 ? (
          <Link
            href={getHistoryHref(page - 1, filters)}
            rel="prev"
            className={LINK_CLASS}
          >
            <ChevronLeft aria-hidden="true" />
            Anterior
          </Link>
        ) : null}
      </div>
      <p className="text-muted-foreground text-sm tabular-nums">
        Página {page} de {pageCount}
      </p>
      <div className="flex justify-end">
        {page < pageCount ? (
          <Link
            href={getHistoryHref(page + 1, filters)}
            rel="next"
            className={LINK_CLASS}
          >
            Siguiente
            <ChevronRight aria-hidden="true" />
          </Link>
        ) : null}
      </div>
    </nav>
  )
}
