import { SignOutButton } from '@/components/auth/sign-out-button'
import { Logo } from '@/components/layout/logo'

export function TopBar() {
  return (
    <header className="bg-card border-border sticky top-0 z-40 flex items-center justify-between border-b px-4 py-1 md:hidden">
      <Logo href="/dashboard" />
      <SignOutButton iconOnly />
    </header>
  )
}
