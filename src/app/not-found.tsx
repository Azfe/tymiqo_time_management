import type { Metadata } from 'next'
import Link from 'next/link'
import { Logo } from '@/components/layout/logo'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Página no encontrada',
}

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-12 text-center">
      <Logo href="/" />
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          No encontramos esta página
        </h1>
        <p className="text-muted-foreground">
          Puede que el enlace haya cambiado.
        </p>
      </div>
      <Link
        href="/"
        className={cn(buttonVariants({ size: 'lg' }), 'h-11 px-5 text-base')}
      >
        Volver al inicio
      </Link>
    </main>
  )
}
