import { DailyTotalsFrame } from '@/components/stats/daily-totals-card'
import { Skeleton } from '@/components/ui/skeleton'

// bg-muted is almost the same colour as the background, so the blocks use a
// tinted foreground token to stay visible (as in PageSkeleton).
const BLOCK = 'bg-foreground/10'
const BAR_HEIGHTS = [
  'h-1/3',
  'h-2/3',
  'h-1/2',
  'h-5/6',
  'h-1/4',
  'h-3/5',
  'h-2/5',
]

/** Shape of `DailyTotalsCard` (bars and list) while the sessions load. */
export function DailyTotalsSkeleton() {
  return (
    <div className="motion-reduce:[&_*]:animate-none">
      <DailyTotalsFrame>
        <div
          role="status"
          aria-label="Cargando los últimos 7 días"
          className="flex flex-col gap-6"
        >
          <div className="flex h-56 items-end gap-3 pl-11 sm:h-64">
            {BAR_HEIGHTS.map((height, index) => (
              <Skeleton
                key={index}
                className={`${BLOCK} ${height} flex-1 rounded-b-none`}
              />
            ))}
          </div>
          <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
            {BAR_HEIGHTS.map((_, index) => (
              <Skeleton key={index} className={`${BLOCK} h-5 w-full`} />
            ))}
          </div>
        </div>
      </DailyTotalsFrame>
    </div>
  )
}
