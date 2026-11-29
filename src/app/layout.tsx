import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import { Toaster } from '@/components/ui/sonner'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: {
    template: '%s · Tymiqo',
    default: 'Tymiqo · Make every minute count',
  },
  description:
    'Registra tu tiempo de estudio o trabajo con cronómetro y Pomodoro, organízalo por categorías y mira tu progreso.',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="es" className={`${geistSans.variable} h-full antialiased`}>
      <body className="bg-background text-foreground flex min-h-full flex-col">
        {children}
        <Toaster theme="light" />
      </body>
    </html>
  )
}
