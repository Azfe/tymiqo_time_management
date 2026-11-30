import { useEffect } from 'react'

/**
 * Shows `title` as the document title while it is not `null`, and puts the
 * previous title back afterwards (unless something else changed it, e.g. a
 * navigation to another page).
 */
export function useDocumentTitle(title: string | null): void {
  useEffect(() => {
    if (title === null) return
    const previous = document.title
    document.title = title
    return () => {
      if (document.title === title) document.title = previous
    }
  }, [title])
}
