import { NavLinks } from '@/components/layout/nav-links'

export function BottomNav() {
  return (
    <nav
      aria-label="Navegación principal"
      className="bg-card border-border fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <NavLinks variant="bottom" className="mx-auto flex max-w-md" />
    </nav>
  )
}
