import { z } from 'zod'

/**
 * Fixed category palette. Every colour has at least 3:1 contrast against
 * white (WCAG 1.4.11, non-text UI) and against the white check icon drawn on
 * the selected swatch. `name` is the Spanish accessible name of the swatch.
 * The first colour is the default for a new category.
 */
export const CATEGORY_COLORS = [
  { value: '#2F6FE0', name: 'Azul' },
  { value: '#8B7CF6', name: 'Violeta' },
  { value: '#33A673', name: 'Verde' },
  { value: '#0E8A9A', name: 'Turquesa' },
  { value: '#D64545', name: 'Rojo' },
  { value: '#C2621A', name: 'Naranja' },
  { value: '#D1478A', name: 'Rosa' },
  { value: '#64748B', name: 'Gris' },
] as const

export type CategoryColor = (typeof CATEGORY_COLORS)[number]['value']

export const DEFAULT_CATEGORY_COLOR: CategoryColor = CATEGORY_COLORS[0].value

const COLOR_VALUES = CATEGORY_COLORS.map(({ value }) => value) as [
  CategoryColor,
  ...CategoryColor[],
]

export const CATEGORY_NAME_MAX_LENGTH = 40

export const categorySchema = z.object({
  name: z
    .string({ error: 'Escribe un nombre' })
    .trim()
    .min(1, { error: 'Escribe un nombre' })
    .max(CATEGORY_NAME_MAX_LENGTH, { error: 'Máximo 40 caracteres' }),
  // Hex colours are compared in upper case, so '#2f6fe0' matches '#2F6FE0'.
  color: z
    .string({ error: 'Elige un color' })
    .toUpperCase()
    .pipe(z.enum(COLOR_VALUES, { error: 'Elige un color' })),
})

export type CategoryInput = z.input<typeof categorySchema>
export type CategoryData = z.output<typeof categorySchema>

export const categoryIdSchema = z.uuid({
  error: 'No hemos encontrado ese elemento',
})
