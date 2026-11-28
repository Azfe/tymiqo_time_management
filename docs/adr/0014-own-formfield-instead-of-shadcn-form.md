# ADR-0014: Own `FormField` instead of shadcn `Form`

- **Status:** Accepted
- **Date:** 2026-11-28

## Context

The design assumed the classic shadcn `Form` component, but the `base-nova` style (Base UI) does not provide it.

## Decision

Use **React Hook Form** directly with `zodResolver`, plus a small project component, `FormField`, in `src/components/forms/` (outside `components/ui/`). It joins `Label`, control and error message, linked with `id`, `aria-describedby` and `aria-invalid`. Base UI controls that are not native use `Controller`.

## Consequences

- Accessible fields with one consistent pattern and no extra dependency.
- The project maintains the component, not the shadcn registry.

## Alternatives considered

- **Switching the shadcn style to get `Form`:** it would change every installed component.
- **Another form library on top of React Hook Form:** a new dependency for little gain.
