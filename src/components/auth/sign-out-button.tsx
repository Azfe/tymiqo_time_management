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
  /** Shows only the icon; the label moves to `aria-label`. */
  iconOnly?: boolean
}

export function SignOutButton({
  variant = 'ghost',
  className,
  iconOnly = false,
}: SignOutButtonProps) {
  return (
    <form action={signOut}>
      <SubmitButton
        variant={variant}
        className={className}
        iconOnly={iconOnly}
      />
    </form>
  )
}

function SubmitButton({ variant, className, iconOnly }: SignOutButtonProps) {
  const { pending } = useFormStatus()
  const label = pending ? 'Cerrando sesión…' : 'Cerrar sesión'

  return (
    <Button
      type="submit"
      variant={variant}
      disabled={pending}
      aria-label={iconOnly ? label : undefined}
      className={cn(iconOnly ? 'size-11' : 'h-11 gap-2 px-3', className)}
    >
      <LogOut aria-hidden="true" className={iconOnly ? 'size-5' : undefined} />
      {iconOnly ? null : label}
    </Button>
  )
}
