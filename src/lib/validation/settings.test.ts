import { describe, expect, it } from 'vitest'
import { getFieldErrors } from '@/lib/validation/field-errors'
import {
  GOAL_LIMITS,
  POMODORO_DEFAULTS,
  POMODORO_LIMITS,
  goalHoursToMinutes,
  goalMinutesToHours,
  goalsSchema,
  pomodoroSettingsSchema,
  type GoalField,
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

function goalErrors(input: unknown) {
  const result = goalsSchema.safeParse(input)
  return result.success ? {} : getFieldErrors(result.error)
}

describe('goalsSchema', () => {
  const GOAL_FIELDS: GoalField[] = ['dailyGoalHours', 'weeklyGoalHours']

  describe.each(GOAL_FIELDS)('%s', (field) => {
    const max = GOAL_LIMITS[field]
    const other =
      field === 'dailyGoalHours' ? 'weeklyGoalHours' : 'dailyGoalHours'
    const withValue = (value: unknown) => ({ [other]: null, [field]: value })
    const parsed = (value: unknown) =>
      goalsSchema.parse(withValue(value))[field]

    it.each([0, '0', -1, '-0.5'])('rejects %s (CP-27)', (value) => {
      expect(goalErrors(withValue(value))[field]).toBe('Debe ser mayor que 0')
    })

    it.each(['', '   ', null, undefined])('treats %s as no goal', (value) => {
      expect(parsed(value)).toBeNull()
    })

    it('accepts half-hour steps as numbers or text', () => {
      expect(parsed(0.5)).toBe(0.5)
      expect(parsed('1.5')).toBe(1.5)
      expect(parsed('2,5')).toBe(2.5)
      expect(parsed(' 3 ')).toBe(3)
    })

    it('rejects decimals that are not half hours', () => {
      expect(goalErrors(withValue('1.25'))[field]).toBe(
        'Usa tramos de media hora',
      )
      expect(goalErrors(withValue(0.1))[field]).toBe('Usa tramos de media hora')
    })

    it('accepts the maximum and rejects more', () => {
      expect(parsed(max)).toBe(max)
      expect(goalErrors(withValue(max + 0.5))[field]).toBe(
        `Máximo ${max} horas`,
      )
    })

    it.each(['abc', '1.2.3', Number.NaN, Number.POSITIVE_INFINITY])(
      'asks for a number when the value is %s',
      (value) => {
        expect(goalErrors(withValue(value))[field]).toBe('Escribe un número')
      },
    )
  })

  it('limits the daily goal to 24 h and the weekly goal to 168 h', () => {
    expect(GOAL_LIMITS).toEqual({ dailyGoalHours: 24, weeklyGoalHours: 168 })
  })

  it('accepts both goals empty', () => {
    expect(
      goalsSchema.parse({ dailyGoalHours: '', weeklyGoalHours: '' }),
    ).toEqual({ dailyGoalHours: null, weeklyGoalHours: null })
  })

  it('parses its own output again (form → action)', () => {
    const data = goalsSchema.parse({ dailyGoalHours: '3', weeklyGoalHours: '' })
    expect(goalsSchema.parse(data)).toEqual(data)
  })

  it('ignores extra fields such as user_id', () => {
    expect(
      goalsSchema.parse({
        dailyGoalHours: 1,
        weeklyGoalHours: 5,
        user_id: 'someone-else',
      }),
    ).toEqual({ dailyGoalHours: 1, weeklyGoalHours: 5 })
  })
})

describe('goal conversions', () => {
  it('stores hours as minutes and keeps "no goal"', () => {
    expect(goalHoursToMinutes(0.5)).toBe(30)
    expect(goalHoursToMinutes(3)).toBe(180)
    expect(goalHoursToMinutes(168)).toBe(10080)
    expect(goalHoursToMinutes(null)).toBeNull()
  })

  it('shows minutes as hours and keeps "no goal"', () => {
    expect(goalMinutesToHours(180)).toBe(3)
    expect(goalMinutesToHours(900)).toBe(15)
    expect(goalMinutesToHours(90)).toBe(1.5)
    expect(goalMinutesToHours(null)).toBeNull()
  })

  it.each([0.5, 1, 1.5, 3, 15, 23.5, 24, 167.5, 168])(
    'round-trips %s h',
    (hours) => {
      expect(goalMinutesToHours(goalHoursToMinutes(hours))).toBe(hours)
    },
  )
})
