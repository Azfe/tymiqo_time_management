import { Suspense } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { History } from 'lucide-react'
import { HistoryPagination } from '@/components/history/history-pagination'
import { SessionList } from '@/components/history/session-list'
import { SessionListSkeleton } from '@/components/history/session-list-skeleton'
import { EmptyState } from '@/components/layout/empty-state'
import { PageHeader } from '@/components/layout/page-header'
import { buttonVariants } from '@/components/ui/button'
import { getSessions } from '@/lib/data/sessions'
import { getSettings } from '@/lib/data/settings'
import { getHistoryHref, parsePageParam } from '@/lib/pagination'
import { cn } from '@/lib/utils'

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
      <Suspense fallback={<SessionListSkeleton />}>
        <HistoryContent searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

type HistoryContentProps = Pick<PageProps<'/history'>, 'searchParams'>

async function HistoryContent({ searchParams }: HistoryContentProps) {
  const { page } = await searchParams
  const [result, settings] = await Promise.all([
    getSessions({ page: parsePageParam(page) }),
    getSettings(),
  ])
  // Request time (after reading cookies and the URL), used for "Hoy" / "Ayer".
  const now = new Date()

  if (result.total === 0) {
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

  if (result.sessions.length === 0) {
    return (
      <EmptyState
        icon={History}
        title="Esta página no tiene sesiones"
        description="Puede que hayas borrado sesiones desde otra pestaña."
        action={
          <Link
            href={getHistoryHref(result.pageCount)}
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
        timeZone={settings.timezone}
      />
      <HistoryPagination page={result.page} pageCount={result.pageCount} />
    </div>
  )
}
