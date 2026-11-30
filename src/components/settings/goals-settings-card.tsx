import type { ReactNode } from 'react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

/** Frame of the goals settings section, shared with its skeleton. */
export function GoalsSettingsCard({ children }: { children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 id="goals-settings-title" className="text-lg">
            Objetivos
          </h2>
        </CardTitle>
        <CardDescription>
          Las horas que quieres dedicar cada día y cada semana.
        </CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}
