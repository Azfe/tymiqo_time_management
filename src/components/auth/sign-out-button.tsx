'use client'

import type { ComponentProps } from 'react'
import { LogOut } from 'lucide-react'
import { useFormStatus } from 'react-dom'
import { signOut } from '@/actions/auth'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type SignOutButtonProps = {
  variant?: ComponentProps<typeof Button>['variant']
  className?: string
}

export function SignOutButton({
  variant = 'ghost',
  className,
}: SignOutButtonProps) {
  return (
    <form action={signOut}>
      <SubmitButton variant={variant} className={className} />
    </form>
  )
}

function SubmitButton({ variant, className }: SignOutButtonProps) {
  const { pending } = useFormStatus()

  return (
    <Button
      type="submit"
      variant={variant}
      disabled={pending}
      className={cn('h-11 gap-2 px-3', className)}
    >
      <LogOut aria-hidden="true" />
      {pending ? 'Cerrando sesión…' : 'Cerrar sesión'}
    </Button>
  )
}
