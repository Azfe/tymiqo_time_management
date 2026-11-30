import type { Ref } from 'react'
import { FormField } from '@/components/forms/form-field'
import { Textarea } from '@/components/ui/textarea'
import { SESSION_NOTE_MAX_LENGTH } from '@/lib/validation/sessions'

type SessionNoteFieldProps = {
  value: string
  error?: string
  /** True while the session is being saved: the note can be read, not edited. */
  readOnly?: boolean
  onChange: (note: string) => void
  ref?: Ref<HTMLTextAreaElement>
}

/**
 * Optional note of the session (RF-08). The character counter is linked
 * with `aria-describedby` but not announced on every keystroke; the error
 * appears next to the field as soon as the note is too long.
 */
export function SessionNoteField({
  value,
  error,
  readOnly,
  onChange,
  ref,
}: SessionNoteFieldProps) {
  // Same count as the schema, which trims the note before checking it.
  const length = value.trim().length

  return (
    <FormField
      id="session-note"
      label="Nota (opcional)"
      hint={`${length}/${SESSION_NOTE_MAX_LENGTH} caracteres`}
      error={error}
    >
      {(control) => (
        <Textarea
          {...control}
          ref={ref}
          name="note"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          readOnly={readOnly}
          autoComplete="off"
          placeholder="¿En qué has trabajado?"
          rows={2}
          className="max-h-48 min-h-16"
        />
      )}
    </FormField>
  )
}
