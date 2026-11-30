import { CategorySelectSkeleton } from '@/components/categories/category-select-skeleton'
import { SessionNoteFieldSkeleton } from '@/components/timer/session-note-field-skeleton'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

// bg-muted is almost the same colour as the background, so the blocks use a
// tinted foreground token to stay visible (as in PageSkeleton).
const BLOCK = 'bg-foreground/10'

/** Shape of `TimerCard` while the user's categories and settings load. */
export function TimerCardSkeleton() {
  return (
    <Card className="motion-reduce:[&_*]:animate-none">
      <CardHeader>
        <CardTitle>
          <h2 className="text-lg">Temporizador</h2>
        </CardTitle>
      </CardHeader>
      <CardContent
        role="status"
        aria-label="Cargando el temporizador"
        className="flex flex-col gap-6"
      >
        <Skeleton className={`${BLOCK} h-12 w-full rounded-lg sm:w-60`} />
        <div className="flex flex-col gap-1">
          <Skeleton className={`${BLOCK} h-12 w-56 sm:h-15 sm:w-72`} />
          <Skeleton className={`${BLOCK} h-5 w-32`} />
        </div>
        <CategorySelectSkeleton />
        <SessionNoteFieldSkeleton />
        <div className="flex gap-3">
          <Skeleton
            className={`${BLOCK} h-11 flex-1 rounded-lg sm:w-32 sm:flex-none`}
          />
        </div>
      </CardContent>
    </Card>
  )
}
