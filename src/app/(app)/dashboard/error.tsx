'use client'

import { Button } from '@/components/ui/button'

type DashboardErrorProps = {
  error: unknown
  retry: () => void
}

/**
 * Shown when the dashboard data (the user's categories, settings or time
 * totals) cannot be loaded.
 * A running session is not lost: it stays in `localStorage` and comes back
 * on retry.
 */
export default function DashboardError({ retry }: DashboardErrorProps) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Tu panel</h1>
      <section className="bg-card flex flex-col items-center gap-4 rounded-xl border px-4 py-10 text-center">
        <div role="alert" className="flex flex-col gap-1">
          <h2 className="text-lg font-medium">
            No se ha podido cargar el panel
          </h2>
          <p className="text-muted-foreground">
            Tu temporizador sigue guardado. Inténtalo de nuevo.
          </p>
        </div>
        <Button className="h-11 px-5" onClick={() => retry()}>
          Reintentar
        </Button>
      </section>
    </div>
  )
}
