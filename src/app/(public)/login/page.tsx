import type { Metadata } from 'next'
import Link from 'next/link'
import { SignInForm } from '@/components/auth/sign-in-form'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export const metadata: Metadata = {
  title: 'Iniciar sesión',
}

export default function LoginPage() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
      <Card className="[--card-spacing:--spacing(6)]">
        <CardHeader>
          <CardTitle>
            <h1 className="text-2xl font-semibold tracking-tight">
              Inicia sesión
            </h1>
          </CardTitle>
          <CardDescription>Sigue donde lo dejaste.</CardDescription>
        </CardHeader>
        <CardContent>
          <SignInForm />
        </CardContent>
      </Card>
      <p className="text-muted-foreground text-center text-sm">
        ¿No tienes cuenta?{' '}
        <Link
          href="/signup"
          className="text-primary-text focus-visible:ring-ring/50 inline-flex min-h-11 items-center rounded-md font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3"
        >
          Crea una
        </Link>
      </p>
    </div>
  )
}
