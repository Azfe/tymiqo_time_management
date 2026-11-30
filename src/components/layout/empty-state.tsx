import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

type EmptyStateProps = {
  icon: LucideIcon
  title: string
  description?: string
  action?: ReactNode
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <section className="bg-card flex flex-col items-center gap-4 rounded-xl border px-4 py-10 text-center">
      <span className="bg-primary/10 flex size-12 items-center justify-center rounded-full">
        <Icon aria-hidden="true" className="text-ring size-6" />
      </span>
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-medium">{title}</h2>
        {description ? (
          <p className="text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action}
    </section>
  )
}
