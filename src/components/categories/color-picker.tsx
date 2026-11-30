'use client'

import type { Ref } from 'react'
import { Check } from 'lucide-react'
import { CATEGORY_COLORS } from '@/lib/validation/categories'

type ColorPickerProps = {
  id: string
  label: string
  name: string
  value: string
  error?: string
  inputRef?: Ref<HTMLInputElement>
  onChange: (value: string) => void
  onBlur: () => void
}

/**
 * Radio group of the fixed category palette. Native radios give arrow-key
 * navigation; the selected swatch shows a check icon and a ring, not only
 * its colour.
 */
export function ColorPicker({
  id,
  label,
  name,
  value,
  error,
  inputRef,
  onChange,
  onBlur,
}: ColorPickerProps) {
  const labelId = `${id}-label`
  const errorId = error ? `${id}-error` : undefined
  const selected = value.toUpperCase()
  const hasSelection = CATEGORY_COLORS.some((c) => c.value === selected)

  return (
    <div className="flex flex-col gap-2">
      <span id={labelId} className="text-sm leading-none font-medium">
        {label}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        aria-describedby={errorId}
        aria-invalid={error ? true : undefined}
        className="flex flex-wrap gap-1"
      >
        {CATEGORY_COLORS.map((color, index) => {
          const checked = color.value === selected
          const receivesRef = checked || (!hasSelection && index === 0)
          return (
            <label
              key={color.value}
              className="flex size-11 cursor-pointer items-center justify-center rounded-full"
            >
              <input
                ref={receivesRef ? inputRef : undefined}
                type="radio"
                name={name}
                value={color.value}
                checked={checked}
                aria-label={color.name}
                onChange={() => onChange(color.value)}
                onBlur={onBlur}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                style={{ backgroundColor: color.value }}
                className="ring-offset-background peer-checked:ring-foreground peer-focus-visible:outline-ring flex size-8 items-center justify-center rounded-full ring-offset-2 peer-checked:ring-2 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-4"
              >
                {checked ? (
                  <Check className="text-primary-foreground size-4" />
                ) : null}
              </span>
            </label>
          )
        })}
      </div>
      {error ? (
        <p id={errorId} className="text-destructive text-sm">
          {error}
        </p>
      ) : null}
    </div>
  )
}
