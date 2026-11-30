import { CategorySplitSkeleton } from '@/components/stats/category-split-skeleton'
import { DailyTotalsSkeleton } from '@/components/stats/daily-totals-skeleton'
import { PeriodTotalsSkeleton } from '@/components/stats/period-totals-skeleton'
import { StreakSkeleton } from '@/components/stats/streak-skeleton'
import { Skeleton } from '@/components/ui/skeleton'

export default function StatsLoading() {
  return (
    <div className="flex flex-col gap-6 motion-reduce:[&_*]:animate-none">
      <div className="flex flex-col gap-2">
        <Skeleton className="bg-foreground/10 h-8 w-40" />
        <Skeleton className="bg-foreground/10 h-5 w-full max-w-80" />
      </div>
      <PeriodTotalsSkeleton />
      <DailyTotalsSkeleton />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <CategorySplitSkeleton />
        <StreakSkeleton />
      </div>
    </div>
  )
}
