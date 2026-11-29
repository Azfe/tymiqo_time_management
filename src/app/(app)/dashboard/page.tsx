import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Panel',
}

export default function DashboardPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-2 px-4 py-6 sm:px-6 md:py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Tu panel</h1>
      <p className="text-muted-foreground">
        Aquí verás tu temporizador y tu progreso.
      </p>
    </main>
  )
}
