import type { ReactNode } from 'react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

/** Frame of the Pomodoro settings section, shared with its skeleton. */
export function PomodoroSettingsCard({ children }: { children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 id="pomodoro-settings-title" className="text-lg">
            Pomodoro
          </h2>
        </CardTitle>
        <CardDescription>
          Duración de los bloques de foco y de los descansos.
        </CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}
