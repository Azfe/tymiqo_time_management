import { describe, expect, it } from 'vitest'
import { resolveCategoryId } from '@/lib/categories'

const STUDY = '6f1c2b0e-8d4a-4c3b-9e2f-1a2b3c4d5e6f'
const READING = '0b9e8d7c-6a5b-4c3d-8e1f-2a3b4c5d6e7f'
const DELETED = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d'

const categories = [{ id: STUDY }, { id: READING }]

describe('resolveCategoryId', () => {
  it('keeps a category that is in the list', () => {
    expect(resolveCategoryId(STUDY, categories)).toBe(STUDY)
    expect(resolveCategoryId(READING, categories)).toBe(READING)
  })

  it('keeps "Sin categoría"', () => {
    expect(resolveCategoryId(null, categories)).toBeNull()
  })

  it('falls back to null for a category that no longer exists', () => {
    expect(resolveCategoryId(DELETED, categories)).toBeNull()
  })

  it('falls back to null when there are no categories', () => {
    expect(resolveCategoryId(STUDY, [])).toBeNull()
    expect(resolveCategoryId(null, [])).toBeNull()
  })
})
