import { Skeleton } from '@/components/ui/skeleton'

// bg-muted is almost the same colour as the background, so the blocks use a
// tinted foreground token to stay visible (as in PageSkeleton).
const BLOCK = 'bg-foreground/10'
const DAYS = [3, 2]

export function SessionListSkeleton() {
  return (
    <div
      role="status"
      aria-label="Cargando sesiones"
      className="flex flex-col gap-6 motion-reduce:[&_*]:animate-none"
    >
      <Skeleton className={`${BLOCK} h-5 w-36`} />
      {DAYS.map((rows, day) => (
        <div key={day} className="flex flex-col gap-2">
          <Skeleton className={`${BLOCK} h-6 w-48`} />
          <ul className="bg-card divide-y rounded-xl border">
            {Array.from({ length: rows }, (_, index) => (
              <li key={index} className="flex items-start gap-3 py-2 pr-1 pl-4">
                <div className="flex flex-1 flex-col gap-2 py-1">
                  <Skeleton className={`${BLOCK} h-5 w-full max-w-44`} />
                  <Skeleton className={`${BLOCK} h-4 w-full max-w-56`} />
                </div>
                <Skeleton className={`${BLOCK} size-11 shrink-0 rounded-lg`} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
