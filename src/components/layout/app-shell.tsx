import type { ReactNode } from 'react'
import { BottomNav } from '@/components/layout/bottom-nav'
import { Sidebar } from '@/components/layout/sidebar'
import { TopBar } from '@/components/layout/top-bar'

type AppShellProps = {
  account: ReactNode
  children: ReactNode
}

export function AppShell({ account, children }: AppShellProps) {
  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <Sidebar account={account} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        {/* Bottom padding on mobile keeps content clear of the fixed BottomNav */}
        <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 pt-6 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 md:px-10 md:py-12">
          {children}
        </main>
      </div>
      <BottomNav />
    </div>
  )
}
