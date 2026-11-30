import { Skeleton } from '@/components/ui/skeleton'

// bg-muted is almost the same colour as the background, so the blocks use a
// tinted foreground token to stay visible (as in PageSkeleton).
const BLOCK = 'bg-foreground/10'
const ROWS = 3

export function CategoryListSkeleton() {
  return (
    <div
      role="status"
      aria-label="Cargando categorías"
      className="flex flex-col gap-4 motion-reduce:[&_*]:animate-none"
    >
      <div className="flex justify-end">
        <Skeleton className={`${BLOCK} h-11 w-44 rounded-lg`} />
      </div>
      <ul className="bg-card divide-y rounded-xl border">
        {Array.from({ length: ROWS }, (_, index) => (
          <li
            key={index}
            className="flex min-h-14 items-center gap-3 py-1 pr-1 pl-4"
          >
            <Skeleton className={`${BLOCK} size-3 shrink-0 rounded-full`} />
            <Skeleton className={`${BLOCK} h-5 max-w-40 flex-1`} />
            <Skeleton className={`${BLOCK} ml-auto size-11 rounded-lg`} />
            <Skeleton className={`${BLOCK} size-11 rounded-lg`} />
          </li>
        ))}
      </ul>
    </div>
  )
}
