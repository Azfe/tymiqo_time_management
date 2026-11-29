import {
  ChartColumn,
  History,
  LayoutDashboard,
  Settings,
  Tags,
  type LucideIcon,
} from 'lucide-react'

export type NavItemConfig = {
  href: string
  label: string
  icon: LucideIcon
}

export const NAV_ITEMS: readonly NavItemConfig[] = [
  { href: '/dashboard', label: 'Panel', icon: LayoutDashboard },
  { href: '/history', label: 'Historial', icon: History },
  { href: '/stats', label: 'Estadísticas', icon: ChartColumn },
  { href: '/categories', label: 'Categorías', icon: Tags },
  { href: '/settings', label: 'Ajustes', icon: Settings },
]
