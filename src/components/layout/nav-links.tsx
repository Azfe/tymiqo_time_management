'use client'

import { NavItem, type NavItemVariant } from '@/components/layout/nav-item'
import { NAV_ITEMS } from '@/components/layout/nav-items'
import { cn } from '@/lib/utils'

type NavLinksProps = {
  variant: NavItemVariant
  className?: string
}

/**
 * Client list of the main navigation items. It lives on the client because
 * the Lucide icon components cannot be passed as props from the server.
 */
export function NavLinks({ variant, className }: NavLinksProps) {
  return (
    <ul className={className}>
      {NAV_ITEMS.map((item) => (
        <li
          key={item.href}
          className={cn(variant === 'bottom' && 'flex min-w-0 flex-1')}
        >
          <NavItem {...item} variant={variant} />
        </li>
      ))}
    </ul>
  )
}
