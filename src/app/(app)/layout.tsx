import { Suspense, type ReactNode } from 'react'
import { redirect } from 'next/navigation'
import { AppShell } from '@/components/layout/app-shell'
import { PageSkeleton } from '@/components/layout/page-skeleton'
import { Skeleton } from '@/components/ui/skeleton'
import { getCurrentUser } from '@/lib/data/auth'

export default function AppLayout({ children }: LayoutProps<'/'>) {
  // With Cache Components the session is read at request time, so the user
  // checks stream in behind Suspense while the navigation renders at once.
  return (
    <AppShell
      account={
        <Suspense fallback={<Skeleton className="mx-3 h-4 w-40" />}>
          <AccountEmail />
        </Suspense>
      }
    >
      <Suspense fallback={<PageSkeleton />}>
        <RequireUser>{children}</RequireUser>
      </Suspense>
    </AppShell>
  )
}

/** Second barrier after `src/proxy.ts` (ADR-0018). */
async function RequireUser({ children }: { children: ReactNode }) {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  return children
}

async function AccountEmail() {
  const user = await getCurrentUser()
  if (!user?.email) return null

  return (
    <p
      className="text-muted-foreground truncate px-3 text-xs"
      title={user.email}
    >
      {user.email}
    </p>
  )
}
