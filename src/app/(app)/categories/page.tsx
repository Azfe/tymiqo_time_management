import { Suspense } from 'react'
import type { Metadata } from 'next'
import { Tags } from 'lucide-react'
import { CategoryList } from '@/components/categories/category-list'
import { CategoryListSkeleton } from '@/components/categories/category-list-skeleton'
import { NewCategoryButton } from '@/components/categories/new-category-button'
import { EmptyState } from '@/components/layout/empty-state'
import { PageHeader } from '@/components/layout/page-header'
import { getCategories } from '@/lib/data/categories'

export const metadata: Metadata = {
  title: 'Categorías',
}

export default function CategoriesPage() {
  // The header is static; the list reads the session, so it streams in
  // behind its own Suspense boundary (Cache Components).
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Categorías"
        description="Organiza tus sesiones por temas, cada uno con su color."
      />
      <Suspense fallback={<CategoryListSkeleton />}>
        <Categories />
      </Suspense>
    </div>
  )
}

async function Categories() {
  const categories = await getCategories()

  if (categories.length === 0) {
    return (
      <EmptyState
        icon={Tags}
        title="Crea categorías para organizar tu tiempo"
        description="Por ejemplo: Programación, Inglés o Lectura."
        action={<NewCategoryButton />}
      />
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <NewCategoryButton />
      </div>
      <CategoryList categories={categories} />
    </div>
  )
}
