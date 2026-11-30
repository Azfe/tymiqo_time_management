import { describe, expect, it } from 'vitest'
import { getFieldErrors } from '@/lib/validation/field-errors'
import {
  POMODORO_DEFAULTS,
  POMODORO_LIMITS,
  pomodoroSettingsSchema,
  type PomodoroField,
} from '@/lib/validation/settings'

function fieldErrors(input: unknown) {
  const result = pomodoroSettingsSchema.safeParse(input)
  return result.success ? {} : getFieldErrors(result.error)
}

const RANGE_MESSAGES: Record<PomodoroField, string> = {
  focusMinutes: 'Entre 5 y 120 minutos',
  shortBreakMinutes: 'Entre 1 y 30 minutos',
  longBreakMinutes: 'Entre 5 y 60 minutos',
  longBreakInterval: 'Entre 2 y 10 bloques',
}

const FIELDS = Object.keys(RANGE_MESSAGES) as PomodoroField[]

describe('POMODORO_DEFAULTS', () => {
  it('are 25 / 5 / 15 minutes with a long break every 4 blocks', () => {
    expect(POMODORO_DEFAULTS).toEqual({
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      longBreakInterval: 4,
    })
  })

  it('are valid settings', () => {
    expect(pomodoroSettingsSchema.parse(POMODORO_DEFAULTS)).toEqual(
      POMODORO_DEFAULTS,
    )
  })
})

describe('POMODORO_LIMITS', () => {
  it('match the database checks', () => {
    expect(POMODORO_LIMITS).toEqual({
      focusMinutes: { min: 5, max: 120 },
      shortBreakMinutes: { min: 1, max: 30 },
      longBreakMinutes: { min: 5, max: 60 },
      longBreakInterval: { min: 2, max: 10 },
    })
  })
})

describe('pomodoroSettingsSchema', () => {
  describe.each(FIELDS)('%s', (field) => {
    const { min, max } = POMODORO_LIMITS[field]
    const withValue = (value: unknown) => ({
      ...POMODORO_DEFAULTS,
      [field]: value,
    })

    it('accepts the minimum and the maximum', () => {
      expect(pomodoroSettingsSchema.safeParse(withValue(min)).success).toBe(
        true,
      )
      expect(pomodoroSettingsSchema.safeParse(withValue(max)).success).toBe(
        true,
      )
    })

    it('rejects a value below the minimum', () => {
      expect(fieldErrors(withValue(min - 1))[field]).toBe(RANGE_MESSAGES[field])
    })

    it('rejects a value above the maximum', () => {
      expect(fieldErrors(withValue(max + 1))[field]).toBe(RANGE_MESSAGES[field])
    })

    it('rejects decimals', () => {
      expect(fieldErrors(withValue(min + 0.5))[field]).toBe(
        'Usa un número entero',
      )
    })

    it.each([Number.NaN, undefined, null, '', '10'])(
      'asks for a number when the value is %s',
      (value) => {
        expect(fieldErrors(withValue(value))[field]).toBe('Escribe un número')
      },
    )
  })

  it('reports every missing field', () => {
    expect(Object.keys(fieldErrors({})).sort()).toEqual([...FIELDS].sort())
  })

  it('ignores extra fields such as user_id', () => {
    const result = pomodoroSettingsSchema.parse({
      ...POMODORO_DEFAULTS,
      user_id: 'someone-else',
    })
    expect(result).toEqual(POMODORO_DEFAULTS)
  })
})
