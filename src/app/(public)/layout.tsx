import { Logo } from '@/components/layout/logo'

export default function PublicLayout({ children }: LayoutProps<'/'>) {
  return (
    <>
      <header className="mx-auto w-full max-w-5xl px-4 py-3 sm:px-6">
        <Logo href="/" />
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-12 sm:px-6 md:pt-12">
        {children}
      </main>
    </>
  )
}
