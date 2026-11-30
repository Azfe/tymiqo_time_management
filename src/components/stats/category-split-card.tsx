import type { ReactNode } from 'react'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { NO_CATEGORY_LABEL } from '@/lib/categories'
import type { Category } from '@/lib/data/categories'
import type { CategoryShare } from '@/lib/time/category-split'
import { formatDuration } from '@/lib/time/format'
import { cn } from '@/lib/utils'

const TITLE_ID = 'category-split-title'

/** Frame of the split-by-category card, shared with its skeleton. */
export function CategorySplitFrame({ children }: { children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 id={TITLE_ID} className="text-lg">
            Por categoría · Últimos 30 días
          </h2>
        </CardTitle>
        <CardDescription>Cómo repartes tu tiempo de foco.</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

type CategorySplitCardProps = {
  shares: CategoryShare<Category>[]
}

/**
 * Hours and percentage per category in the last 30 days (RF-19). The text
 * carries the data; the dot and the bar are decorative.
 */
export function CategorySplitCard({ shares }: CategorySplitCardProps) {
  if (shares.length === 0) {
    return (
      <CategorySplitFrame>
        <div className="flex flex-col items-start gap-4">
          <p className="text-muted-foreground">
            Aún no hay tiempo registrado en los últimos 30 días.
          </p>
          <Link href="/dashboard" className={cn(buttonVariants(), 'h-11 px-5')}>
            Empezar una sesión
          </Link>
        </div>
      </CategorySplitFrame>
    )
  }

  return (
    <CategorySplitFrame>
      <ul aria-labelledby={TITLE_ID} className="flex flex-col gap-4">
        {shares.map(({ category, seconds, percent }) => (
          <li key={category?.id ?? 'none'} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-4 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  style={
                    category ? { backgroundColor: category.color } : undefined
                  }
                  className={cn(
                    'size-3 shrink-0 self-center rounded-full',
                    !category && 'border-muted-foreground border border-dashed',
                  )}
                />
                <span className="truncate font-medium">
                  {category?.name ?? NO_CATEGORY_LABEL}
                </span>
              </span>
              <span className="shrink-0 tabular-nums">
                {formatDuration(seconds)} · {percent} %
              </span>
            </div>
            <div aria-hidden="true" className="bg-muted h-2 rounded-full">
              <div
                style={{
                  width: `${percent}%`,
                  ...(category ? { backgroundColor: category.color } : {}),
                }}
                className={cn(
                  'h-full rounded-full',
                  !category && 'bg-muted-foreground',
                )}
              />
            </div>
          </li>
        ))}
      </ul>
    </CategorySplitFrame>
  )
}
