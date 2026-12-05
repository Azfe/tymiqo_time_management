import type { Metadata } from 'next'
import Link from 'next/link'
import { SignUpForm } from '@/components/auth/sign-up-form'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export const metadata: Metadata = {
  title: 'Crear cuenta',
}

export default function SignUpPage() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
      <Card className="[--card-spacing:--spacing(6)]">
        <CardHeader>
          <CardTitle>
            <h1 className="text-2xl font-semibold tracking-tight">
              Crea tu cuenta
            </h1>
          </CardTitle>
          <CardDescription>
            Empieza a registrar tu tiempo en un minuto.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SignUpForm />
        </CardContent>
      </Card>
      <p className="text-muted-foreground text-center text-sm">
        ¿Ya tienes cuenta?{' '}
        <Link
          href="/login"
          className="text-primary-text focus-visible:ring-ring/50 inline-flex min-h-11 items-center rounded-md font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3"
        >
          Inicia sesión
        </Link>
      </p>
    </div>
  )
}
