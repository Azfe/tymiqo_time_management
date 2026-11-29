import { Skeleton } from '@/components/ui/skeleton'

// bg-muted is almost the same colour as bg-background, so the blocks use a
// tinted foreground token to stay visible.
const BLOCK = 'bg-foreground/10'

export function PageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Cargando"
      className="flex flex-col gap-6 motion-reduce:[&_*]:animate-none"
    >
      <div className="flex flex-col gap-2">
        <Skeleton className={`${BLOCK} h-8 w-48`} />
        <Skeleton className={`${BLOCK} h-5 w-full max-w-72`} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className={`${BLOCK} h-40 rounded-xl`} />
        <Skeleton className={`${BLOCK} h-40 rounded-xl`} />
      </div>
    </div>
  )
}
