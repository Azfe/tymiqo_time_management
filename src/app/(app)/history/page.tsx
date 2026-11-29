import type { Metadata } from 'next'
import { PageHeader } from '@/components/layout/page-header'

export const metadata: Metadata = {
  title: 'Historial',
}

export default function HistoryPage() {
  return (
    <PageHeader
      title="Historial"
      description="Aquí verás tus sesiones guardadas."
    />
  )
}
