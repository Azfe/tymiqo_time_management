'use client'

import { useState, type ComponentProps } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

type PasswordInputProps = Omit<ComponentProps<'input'>, 'type'> & {
  id: string
  autoComplete: 'current-password' | 'new-password'
}

/**
 * Password input with a show/hide toggle. Receives the FormField control
 * props, the React Hook Form registration and the autocomplete hint.
 */
export function PasswordInput({ className, ...props }: PasswordInputProps) {
  const [showPassword, setShowPassword] = useState(false)

  return (
    <div className="relative">
      <Input
        {...props}
        type={showPassword ? 'text' : 'password'}
        className={cn('h-11 pr-12', className)}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        aria-controls={props.id}
        onClick={() => setShowPassword((value) => !value)}
        className="text-muted-foreground absolute top-0 right-0 size-11"
      >
        {showPassword ? (
          <EyeOff aria-hidden="true" />
        ) : (
          <Eye aria-hidden="true" />
        )}
      </Button>
    </div>
  )
}
