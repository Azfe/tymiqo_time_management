import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { getFieldErrors } from '@/lib/validation/field-errors'

const schema = z.object({
  name: z.string().min(1, 'Requerido').min(3, 'Muy corto'),
  nested: z.object({ value: z.number('Número') }),
})

function errorsFor(input: unknown) {
  const result = schema.safeParse(input)
  if (result.success) throw new Error('Expected a failed parse')
  return getFieldErrors(result.error)
}

describe('getFieldErrors', () => {
  it('keeps only the first message per field', () => {
    expect(errorsFor({ name: '', nested: { value: 1 } })).toEqual({
      name: 'Requerido',
    })
  })

  it('joins nested paths with dots', () => {
    expect(errorsFor({ name: 'Ana', nested: {} })).toEqual({
      'nested.value': 'Número',
    })
  })

  it('ignores issues without a path', () => {
    const result = z.string().safeParse(1)
    if (result.success) throw new Error('Expected a failed parse')
    expect(getFieldErrors(result.error)).toEqual({})
  })
})
