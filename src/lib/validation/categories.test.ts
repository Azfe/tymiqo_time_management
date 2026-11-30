import { describe, expect, it } from 'vitest'
import {
  CATEGORY_COLORS,
  DEFAULT_CATEGORY_COLOR,
  categoryIdSchema,
  categorySchema,
} from '@/lib/validation/categories'
import { getFieldErrors } from '@/lib/validation/field-errors'

const valid = { name: 'Inglés', color: '#2F6FE0' }

function fieldErrors(input: unknown) {
  const result = categorySchema.safeParse(input)
  return result.success ? {} : getFieldErrors(result.error)
}

/** WCAG 2.x relative luminance of a `#RRGGBB` colour. */
function relativeLuminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrastWithWhite(hex: string): number {
  return 1.05 / (relativeLuminance(hex) + 0.05)
}

describe('CATEGORY_COLORS', () => {
  it('has exactly 8 unique colours with Spanish names', () => {
    expect(CATEGORY_COLORS).toHaveLength(8)
    expect(new Set(CATEGORY_COLORS.map((c) => c.value)).size).toBe(8)
    expect(new Set(CATEGORY_COLORS.map((c) => c.name)).size).toBe(8)
    for (const { value, name } of CATEGORY_COLORS) {
      expect(value).toMatch(/^#[0-9A-F]{6}$/)
      expect(name.length).toBeGreaterThan(0)
    }
  })

  it('includes the colours used by the demo seed data', () => {
    const values = CATEGORY_COLORS.map((c) => c.value)
    expect(values).toEqual(
      expect.arrayContaining(['#2F6FE0', '#8B7CF6', '#33A673']),
    )
  })

  it('uses the first colour as the default', () => {
    expect(DEFAULT_CATEGORY_COLOR).toBe(CATEGORY_COLORS[0].value)
  })

  // Ratios against white: Azul 4.70, Violeta 3.33, Verde 3.07, Turquesa 4.10,
  // Rojo 4.38, Naranja 4.15, Rosa 4.22, Gris 4.76.
  it.each(CATEGORY_COLORS.map((c) => [c.name, c.value] as const))(
    '%s (%s) has at least 3:1 contrast against white',
    (_name, value) => {
      expect(contrastWithWhite(value)).toBeGreaterThanOrEqual(3)
    },
  )

  it('computes known contrast ratios correctly', () => {
    expect(contrastWithWhite('#000000')).toBeCloseTo(21, 5)
    expect(contrastWithWhite('#FFFFFF')).toBeCloseTo(1, 5)
  })
})

describe('categorySchema', () => {
  it('accepts a valid name and palette colour', () => {
    expect(categorySchema.parse(valid)).toEqual(valid)
  })

  it('accepts every palette colour', () => {
    for (const { value } of CATEGORY_COLORS) {
      expect(categorySchema.safeParse({ ...valid, color: value }).success).toBe(
        true,
      )
    }
  })

  it('normalises a lower-case palette colour to upper case', () => {
    const result = categorySchema.parse({ ...valid, color: '#2f6fe0' })
    expect(result.color).toBe('#2F6FE0')
  })

  it('trims the name', () => {
    expect(categorySchema.parse({ ...valid, name: '  Lectura  ' }).name).toBe(
      'Lectura',
    )
  })

  it.each(['', '   '])('asks for a name when it is "%s"', (name) => {
    expect(fieldErrors({ ...valid, name }).name).toBe('Escribe un nombre')
  })

  it('accepts names of 1 and 40 characters', () => {
    expect(categorySchema.safeParse({ ...valid, name: 'a' }).success).toBe(true)
    expect(
      categorySchema.safeParse({ ...valid, name: 'a'.repeat(40) }).success,
    ).toBe(true)
  })

  it('rejects a name of 41 characters', () => {
    expect(fieldErrors({ ...valid, name: 'a'.repeat(41) }).name).toBe(
      'Máximo 40 caracteres',
    )
  })

  it('counts the length after trimming', () => {
    expect(
      categorySchema.safeParse({ ...valid, name: ` ${'a'.repeat(40)} ` })
        .success,
    ).toBe(true)
  })

  it.each(['#FFF', 'blue', '#123456', '2F6FE0', ''])(
    'rejects the colour "%s"',
    (color) => {
      expect(fieldErrors({ ...valid, color }).color).toBe('Elige un color')
    },
  )

  it('reports required messages when fields are missing', () => {
    expect(fieldErrors({})).toEqual({
      name: 'Escribe un nombre',
      color: 'Elige un color',
    })
  })

  it('ignores extra fields such as user_id', () => {
    const result = categorySchema.parse({ ...valid, user_id: 'someone-else' })
    expect(result).toEqual(valid)
  })
})

describe('categoryIdSchema', () => {
  it('accepts a uuid', () => {
    const id = '3f2b8c1e-5d4a-4b6f-9c8e-1a2b3c4d5e6f'
    expect(categoryIdSchema.parse(id)).toBe(id)
  })

  it.each(['', 'abc', '123', '3f2b8c1e-5d4a-4b6f-9c8e'])(
    'rejects "%s"',
    (id) => {
      const result = categoryIdSchema.safeParse(id)
      expect(result.success).toBe(false)
      expect(result.error?.issues[0]?.message).toBe(
        'No hemos encontrado ese elemento',
      )
    },
  )
})
