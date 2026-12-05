import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import { ThemeProvider } from '@/components/theme-provider'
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
    // next-themes sets the theme class and `color-scheme` on <html> before
    // hydration, so its attributes differ from the server HTML on purpose.
    <html
      lang="es"
      className={`${geistSans.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="bg-background text-foreground flex min-h-full flex-col">
        <ThemeProvider>
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
