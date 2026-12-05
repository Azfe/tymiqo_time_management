'use client'

import { Check, Monitor, Moon, Sun, type LucideIcon } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useHydrated } from '@/hooks/use-hydrated'
import { toThemeOption, type ThemeOption } from '@/lib/theme'

const OPTIONS: { value: ThemeOption; label: string; icon: LucideIcon }[] = [
  { value: 'system', label: 'Sistema', icon: Monitor },
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'dark', label: 'Oscuro', icon: Moon },
]

/**
 * Theme radio group: applies the choice at once, without a save button.
 * Native radios give arrow-key navigation; the selected option shows a
 * check icon, a thicker border and a heavier label, not only a colour.
 * The stored theme is only known in the browser, so until hydration no
 * option is checked and the group is disabled.
 */
export function ThemePicker() {
  const { theme, setTheme } = useTheme()
  const hydrated = useHydrated()
  const selected = hydrated ? toThemeOption(theme) : null

  return (
    <fieldset disabled={!hydrated} className="flex flex-col gap-3">
      <legend className="mb-3 text-sm leading-none font-medium">Tema</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {OPTIONS.map(({ value, label, icon: Icon }) => {
          const checked = value === selected
          return (
            <label
              key={value}
              className="border-input has-checked:border-primary has-checked:ring-primary has-focus-visible:outline-ring flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm has-checked:font-semibold has-checked:ring-1 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-disabled:cursor-default"
            >
              <input
                type="radio"
                name="theme"
                value={value}
                checked={checked}
                onChange={() => setTheme(value)}
                className="sr-only"
              />
              <Icon aria-hidden="true" className="text-ring size-5 shrink-0" />
              <span className="flex-1">{label}</span>
              {checked ? (
                <Check
                  aria-hidden="true"
                  className="text-primary-text size-4 shrink-0"
                />
              ) : null}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
