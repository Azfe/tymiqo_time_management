import { CategoryListSkeleton } from '@/components/categories/category-list-skeleton'
import { Skeleton } from '@/components/ui/skeleton'

export default function CategoriesLoading() {
  return (
    <div className="flex flex-col gap-6 motion-reduce:[&_*]:animate-none">
      <div className="flex flex-col gap-2">
        <Skeleton className="bg-foreground/10 h-8 w-40" />
        <Skeleton className="bg-foreground/10 h-5 w-full max-w-80" />
      </div>
      <CategoryListSkeleton />
    </div>
  )
}
