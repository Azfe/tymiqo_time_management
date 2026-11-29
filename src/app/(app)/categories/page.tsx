import type { Metadata } from 'next'
import { PageHeader } from '@/components/layout/page-header'

export const metadata: Metadata = {
  title: 'Categorías',
}

export default function CategoriesPage() {
  return (
    <PageHeader
      title="Categorías"
      description="Aquí podrás organizar tus sesiones por categorías."
    />
  )
}
