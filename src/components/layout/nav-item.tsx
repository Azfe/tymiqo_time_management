'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { NavItemConfig } from '@/components/layout/nav-items'
import { cn } from '@/lib/utils'

export type NavItemVariant = 'sidebar' | 'bottom'

type NavItemProps = NavItemConfig & {
  variant: NavItemVariant
}

/**
 * The active item is marked with a solid primary surface (>= 3:1 against the
 * card) and a heavier label, so it never relies on text colour alone. The
 * dark theme follows its wireframes: a tinted accent surface with light blue
 * text (5.88:1), plus the same heavier label.
 */
export function NavItem({ href, label, icon: Icon, variant }: NavItemProps) {
  const pathname = usePathname()
  const isActive = pathname === href || pathname.startsWith(`${href}/`)

  return (
    <Link
      href={href}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'group text-muted-foreground focus-visible:ring-ring/50 rounded-lg font-medium transition-colors outline-none focus-visible:ring-3 motion-reduce:transition-none',
        variant === 'sidebar'
          ? 'not-aria-[current=page]:hover:bg-muted not-aria-[current=page]:hover:text-foreground aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground dark:aria-[current=page]:bg-sidebar-accent dark:aria-[current=page]:text-sidebar-accent-foreground flex min-h-11 items-center gap-3 px-3 text-sm aria-[current=page]:font-semibold'
          : 'not-aria-[current=page]:hover:text-foreground aria-[current=page]:text-foreground flex min-h-14 min-w-11 flex-1 flex-col items-center justify-center gap-0.5 px-0.5 text-[11px] leading-tight aria-[current=page]:font-semibold',
      )}
    >
      <span
        className={cn(
          'flex items-center justify-center',
          variant === 'bottom' &&
            'group-aria-[current=page]:bg-primary group-aria-[current=page]:text-primary-foreground dark:group-aria-[current=page]:bg-sidebar-accent dark:group-aria-[current=page]:text-sidebar-accent-foreground h-7 w-12 rounded-full',
        )}
      >
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <span className="max-w-full truncate">{label}</span>
    </Link>
  )
}
