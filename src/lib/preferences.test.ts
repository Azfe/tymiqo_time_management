import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PREFERENCES,
  parseStoredPreferences,
  serializePreferences,
} from '@/lib/preferences'

describe('parseStoredPreferences', () => {
  it('uses the defaults when nothing is stored', () => {
    expect(parseStoredPreferences(null)).toEqual({ sound: true })
  })

  it('reads a stored preference', () => {
    expect(parseStoredPreferences('{"version":1,"sound":false}')).toEqual({
      sound: false,
    })
  })

  it('round-trips through serializePreferences', () => {
    const raw = serializePreferences({ sound: false })
    expect(raw).toBe('{"version":1,"sound":false}')
    expect(parseStoredPreferences(raw)).toEqual({ sound: false })
  })

  it.each([
    ['invalid JSON', '{sound'],
    ['an unknown version', '{"version":2,"sound":false}'],
    ['no version', '{"sound":false}'],
    ['a value that is not an object', '"sound"'],
    ['JSON null', 'null'],
  ])('uses the defaults for %s', (_name, raw) => {
    expect(parseStoredPreferences(raw)).toEqual(DEFAULT_PREFERENCES)
  })

  it('falls back to the default for a malformed sound value', () => {
    expect(parseStoredPreferences('{"version":1,"sound":"no"}')).toEqual({
      sound: true,
    })
    expect(parseStoredPreferences('{"version":1}')).toEqual({ sound: true })
  })

  it('drops unknown fields', () => {
    expect(
      parseStoredPreferences('{"version":1,"sound":false,"theme":"dark"}'),
    ).toEqual({ sound: false })
  })
})
