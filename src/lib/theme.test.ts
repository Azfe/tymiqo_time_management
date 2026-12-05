import { describe, expect, it } from 'vitest'
import { DEFAULT_THEME, THEME_OPTIONS, toThemeOption } from '@/lib/theme'

describe('toThemeOption', () => {
  it.each(THEME_OPTIONS)('keeps the known option "%s"', (option) => {
    expect(toThemeOption(option)).toBe(option)
  })

  it('falls back to the system theme when nothing is stored', () => {
    expect(toThemeOption(undefined)).toBe('system')
    expect(toThemeOption(null)).toBe('system')
    expect(DEFAULT_THEME).toBe('system')
  })

  it('falls back to the system theme for unknown or tampered values', () => {
    expect(toThemeOption('')).toBe('system')
    expect(toThemeOption('Dark')).toBe('system')
    expect(toThemeOption('sepia')).toBe('system')
  })
})
