/**
 * Returns `categoryId` when it is one of `categories`, otherwise `null`
 * ("Sin categoría"). A category deleted in another tab or device must never
 * be shown as selected nor sent with a session.
 */
export function resolveCategoryId(
  categoryId: string | null,
  categories: ReadonlyArray<{ id: string }>,
): string | null {
  if (categoryId === null) return null
  return categories.some(({ id }) => id === categoryId) ? categoryId : null
}
