import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { ThemePicker } from '@/components/settings/theme-picker'

/** Appearance section of Settings (RF-23). */
export function ThemeSettingsCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 id="theme-settings-title" className="text-lg">
            Apariencia
          </h2>
        </CardTitle>
        <CardDescription>
          Elige el tema. Se guarda en este navegador.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ThemePicker />
      </CardContent>
    </Card>
  )
}
