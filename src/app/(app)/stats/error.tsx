'use client'

import { Button } from '@/components/ui/button'

type StatsErrorProps = {
  error: unknown
  retry: () => void
}

export default function StatsError({ retry }: StatsErrorProps) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Estadísticas</h1>
      <section className="bg-card flex flex-col items-center gap-4 rounded-xl border px-4 py-10 text-center">
        <div role="alert" className="flex flex-col gap-1">
          <h2 className="text-lg font-medium">
            No se han podido cargar tus estadísticas
          </h2>
          <p className="text-muted-foreground">Inténtalo de nuevo.</p>
        </div>
        <Button className="h-11 px-5" onClick={() => retry()}>
          Reintentar
        </Button>
      </section>
    </div>
  )
}
