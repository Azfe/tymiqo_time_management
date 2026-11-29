import type { ReactNode } from 'react'
import { SignOutButton } from '@/components/auth/sign-out-button'
import { Logo } from '@/components/layout/logo'
import { NavLinks } from '@/components/layout/nav-links'

type SidebarProps = {
  account: ReactNode
}

export function Sidebar({ account }: SidebarProps) {
  return (
    <aside className="bg-card border-border hidden w-60 shrink-0 flex-col gap-6 border-r px-3 py-4 md:sticky md:top-0 md:flex md:h-svh">
      <div className="px-3">
        <Logo href="/dashboard" />
      </div>
      <nav aria-label="Navegación principal" className="flex-1">
        <NavLinks variant="sidebar" className="flex flex-col gap-1" />
      </nav>
      <div className="border-border flex flex-col gap-2 border-t pt-4">
        {account}
        <SignOutButton className="justify-start" />
      </div>
    </aside>
  )
}
