import { CategorySplitFrame } from '@/components/stats/category-split-card'
import { Skeleton } from '@/components/ui/skeleton'

// bg-muted is almost the same colour as the background, so the blocks use a
// tinted foreground token to stay visible (as in PageSkeleton).
const BLOCK = 'bg-foreground/10'
const BAR_WIDTHS = ['w-3/4', 'w-1/2', 'w-1/4']

/** Shape of `CategorySplitCard` while the sessions load. */
export function CategorySplitSkeleton() {
  return (
    <div className="motion-reduce:[&_*]:animate-none">
      <CategorySplitFrame>
        <div
          role="status"
          aria-label="Cargando el reparto por categoría"
          className="flex flex-col gap-4"
        >
          {BAR_WIDTHS.map((width) => (
            <div key={width} className="flex flex-col gap-1.5">
              <div className="flex justify-between gap-4">
                <Skeleton className={`${BLOCK} h-5 w-28`} />
                <Skeleton className={`${BLOCK} h-5 w-24`} />
              </div>
              <Skeleton className={`${BLOCK} h-2 ${width}`} />
            </div>
          ))}
        </div>
      </CategorySplitFrame>
    </div>
  )
}
