import { CategoryRowActions } from '@/components/categories/category-row-actions'
import type { Category } from '@/lib/data/categories'

export function CategoryList({ categories }: { categories: Category[] }) {
  return (
    <ul className="bg-card divide-y rounded-xl border">
      {categories.map((category) => (
        <li
          key={category.id}
          className="flex min-h-14 items-center gap-3 py-1 pr-1 pl-4"
        >
          <span
            aria-hidden="true"
            style={{ backgroundColor: category.color }}
            className="size-3 shrink-0 rounded-full"
          />
          <span className="min-w-0 flex-1 truncate font-medium">
            {category.name}
          </span>
          <CategoryRowActions category={category} />
        </li>
      ))}
    </ul>
  )
}
