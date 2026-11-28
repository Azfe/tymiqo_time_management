import Link from 'next/link'
import { cn } from '@/lib/utils'

type LogoProps = {
  href?: string
  className?: string
}

export function Logo({ href, className }: LogoProps) {
  const wordmark = (
    <span
      className={cn(
        'text-foreground text-xl font-semibold tracking-tight',
        className,
      )}
    >
      Tymiqo
      <span aria-hidden="true" className="text-ring">
        .
      </span>
    </span>
  )

  if (!href) return wordmark

  return (
    <Link
      href={href}
      className="focus-visible:ring-ring/50 inline-flex min-h-11 items-center rounded-md outline-none focus-visible:ring-3"
    >
      {wordmark}
    </Link>
  )
}
