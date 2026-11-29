'use client'

import { Logo } from '@/components/layout/logo'
import { Button } from '@/components/ui/button'

type ErrorPageProps = {
  error: unknown
  retry: () => void
}

export default function ErrorPage({ retry }: ErrorPageProps) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-12 text-center">
      <Logo />
      <div role="alert" className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          Algo no ha ido bien
        </h1>
        <p className="text-muted-foreground">Inténtalo de nuevo.</p>
      </div>
      <Button size="lg" className="h-11 px-5 text-base" onClick={() => retry()}>
        Reintentar
      </Button>
    </main>
  )
}
