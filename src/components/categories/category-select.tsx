'use client'

import { Select as SelectPrimitive } from '@base-ui/react/select'
import { cn } from '@/lib/utils'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { resolveCategoryId } from '@/lib/categories'
import type { Category } from '@/lib/data/categories'

export const NO_CATEGORY_LABEL = 'Sin categoría'

type CategorySelectProps = {
  categories: Category[]
  /** Selected category id; `null` means "Sin categoría". */
  value: string | null
  onValueChange: (categoryId: string | null) => void
  disabled?: boolean
  label?: string
  className?: string
}

/** Decorative colour dot: the category name is always the text. */
function CategoryDot({ color }: { color: string | null }) {
  return (
    <span
      aria-hidden="true"
      style={color ? { backgroundColor: color } : undefined}
      className={cn(
        'size-3 shrink-0 rounded-full',
        !color && 'border-muted-foreground border border-dashed',
      )}
    />
  )
}

/**
 * Optional category picker: "Sin categoría" first, then the user's
 * categories with their colour. A `value` that is not in `categories`
 * (e.g. deleted elsewhere) is shown as "Sin categoría".
 */
export function CategorySelect({
  categories,
  value,
  onValueChange,
  disabled = false,
  label = 'Categoría',
  className,
}: CategorySelectProps) {
  const selectedId = resolveCategoryId(value, categories)

  function renderValue(categoryId: string | null) {
    const category = categories.find(({ id }) => id === categoryId)
    return (
      <>
        <CategoryDot color={category?.color ?? null} />
        <span className="truncate">{category?.name ?? NO_CATEGORY_LABEL}</span>
      </>
    )
  }

  return (
    <Select<string | null>
      value={selectedId}
      onValueChange={onValueChange}
      disabled={disabled}
    >
      <div className={cn('flex flex-col gap-2', className)}>
        <SelectPrimitive.Label className="text-sm leading-none font-medium select-none">
          {label}
        </SelectPrimitive.Label>
        <SelectTrigger className="w-full min-w-0 text-base data-[size=default]:h-11 sm:w-72 sm:text-sm">
          <SelectValue>{renderValue}</SelectValue>
        </SelectTrigger>
      </div>
      <SelectContent>
        <SelectItem value={null} className="min-h-11">
          <CategoryDot color={null} />
          {NO_CATEGORY_LABEL}
        </SelectItem>
        {categories.map((category) => (
          <SelectItem
            key={category.id}
            value={category.id}
            className="min-h-11"
          >
            <CategoryDot color={category.color} />
            <span className="truncate">{category.name}</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
