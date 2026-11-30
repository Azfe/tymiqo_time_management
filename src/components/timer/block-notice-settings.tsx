'use client'

import { Bell } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import type { BlockNotices } from '@/hooks/use-block-notices'

type BlockNoticeSettingsProps = Pick<
  BlockNotices,
  'setSound' | 'permission' | 'requestPermission'
> & { sound: boolean }

/**
 * Notice options of the Pomodoro panel (RF-12): the chime switch and the
 * browser notification permission, only requested from this button.
 */
export function BlockNoticeSettings({
  sound,
  setSound,
  permission,
  requestPermission,
}: BlockNoticeSettingsProps) {
  return (
    <div className="flex flex-col gap-2 border-t pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <Label className="min-h-11 cursor-pointer gap-3 font-normal">
        <Switch
          checked={sound}
          onCheckedChange={(checked) => setSound(checked)}
        />
        Sonido al terminar cada bloque
      </Label>
      {permission === 'default' ? (
        <Button
          variant="ghost"
          className="h-11 gap-2 self-start px-3 sm:self-auto"
          onClick={requestPermission}
        >
          <Bell aria-hidden="true" />
          Activar avisos del navegador
        </Button>
      ) : null}
      {permission === 'denied' ? (
        <p className="text-muted-foreground text-sm">
          Los avisos del navegador están bloqueados; puedes activarlos en los
          ajustes del navegador.
        </p>
      ) : null}
      {permission === 'granted' ? (
        <p className="text-muted-foreground text-sm">
          Avisos del navegador activados
        </p>
      ) : null}
    </div>
  )
}
