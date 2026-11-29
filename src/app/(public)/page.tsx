import Link from 'next/link'
import { ChartColumn, Tags, Timer, type LucideIcon } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type Benefit = {
  icon: LucideIcon
  title: string
  description: string
}

const benefits: Benefit[] = [
  {
    icon: Timer,
    title: 'Cronómetro y Pomodoro',
    description: 'Mide tu tiempo libre o en bloques de foco con descansos.',
  },
  {
    icon: Tags,
    title: 'Categorías',
    description: 'Organiza tus sesiones por asignatura, proyecto o tarea.',
  },
  {
    icon: ChartColumn,
    title: 'Estadísticas',
    description: 'Mira tus horas por día y cómo avanzas hacia tus metas.',
  },
]

const ctaClassName = 'h-11 w-full px-5 text-base sm:w-auto'

export default function LandingPage() {
  return (
    <div className="flex flex-col gap-12 md:gap-16">
      <section
        aria-labelledby="hero-title"
        className="flex flex-col items-center gap-6 text-center"
      >
        <h1
          id="hero-title"
          lang="en"
          className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl"
        >
          Make every minute count
        </h1>
        <p className="text-muted-foreground max-w-xl text-lg text-pretty">
          Registra tu tiempo de estudio o trabajo, mantén el foco y mira tu
          progreso.
        </p>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Link
            href="/signup"
            className={cn(buttonVariants({ size: 'lg' }), ctaClassName)}
          >
            Empieza gratis
          </Link>
          <Link
            href="/login"
            className={cn(
              buttonVariants({ variant: 'outline', size: 'lg' }),
              ctaClassName,
            )}
          >
            Iniciar sesión
          </Link>
        </div>
      </section>

      <section aria-labelledby="benefits-title">
        <h2 id="benefits-title" className="sr-only">
          Qué puedes hacer con Tymiqo
        </h2>
        <ul className="grid gap-4 md:grid-cols-3 md:gap-6">
          {benefits.map(({ icon: Icon, title, description }) => (
            <li
              key={title}
              className="bg-card text-card-foreground flex flex-col gap-4 rounded-xl border p-6 shadow-sm"
            >
              <Icon aria-hidden="true" className="text-ring size-6" />
              <div className="flex flex-col gap-1">
                <h3 className="font-semibold">{title}</h3>
                <p className="text-muted-foreground text-sm">{description}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
