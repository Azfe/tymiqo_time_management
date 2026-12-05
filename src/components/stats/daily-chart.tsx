'use client'

import {
  Bar,
  BarChart,
  CartesianGrid,
  Rectangle,
  XAxis,
  YAxis,
  type BarShapeProps,
} from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import { usePrefersReducedMotion } from '@/hooks/use-prefers-reduced-motion'
import { formatDuration } from '@/lib/time/format'

export type DailyChartDatum = {
  /** Calendar day, `yyyy-MM-dd`. */
  day: string
  /** Axis label: "lun", "mar"… or "Hoy". */
  shortLabel: string
  /** Tooltip and list label: "Lunes 24" or "Hoy". */
  longLabel: string
  seconds: number
  isToday: boolean
}

// No colour here: the bars use the theme tokens directly (today stands out
// in the dark theme; both tokens are the primary blue in the light theme).
const CHART_CONFIG = {
  hours: { label: 'Tiempo' },
} satisfies ChartConfig

const SECONDS_PER_HOUR = 3600

function isDatum(value: unknown): value is DailyChartDatum {
  return (
    typeof value === 'object' &&
    value !== null &&
    'seconds' in value &&
    typeof value.seconds === 'number' &&
    'longLabel' in value &&
    typeof value.longLabel === 'string'
  )
}

function formatHours(hours: number): string {
  return `${hours.toLocaleString('es-ES', { maximumFractionDigits: 1 })} h`
}

type DailyChartProps = {
  days: DailyChartDatum[]
  /** Accessible name of the chart. */
  label: string
}

/**
 * Bar chart of hours per day (RF-18). Exposed as one image with an
 * accessible name; the same data is listed as text next to it.
 */
export function DailyChart({ days, label }: DailyChartProps) {
  const reducedMotion = usePrefersReducedMotion()
  const data = days.map((day) => ({
    ...day,
    hours: day.seconds / SECONDS_PER_HOUR,
  }))

  return (
    <ChartContainer
      config={CHART_CONFIG}
      role="img"
      aria-label={label}
      className="aspect-auto h-56 w-full sm:h-64"
    >
      <BarChart
        data={data}
        accessibilityLayer={false}
        margin={{ top: 8, right: 0, bottom: 0, left: 0 }}
      >
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="shortLabel"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          interval={0}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={44}
          tickFormatter={formatHours}
        />
        <ChartTooltip
          cursor={false}
          isAnimationActive={!reducedMotion}
          content={
            <ChartTooltipContent
              labelFormatter={(_, payload) => {
                const datum = payload[0]?.payload
                return isDatum(datum) ? datum.longLabel : null
              }}
              formatter={(_, __, item) =>
                isDatum(item.payload) ? (
                  <span className="text-foreground font-medium tabular-nums">
                    {formatDuration(item.payload.seconds)}
                  </span>
                ) : null
              }
            />
          }
        />
        <Bar
          dataKey="hours"
          radius={[4, 4, 0, 0]}
          isAnimationActive={!reducedMotion}
          shape={(props: BarShapeProps) => (
            <Rectangle
              {...props}
              fill={
                data[props.index]?.isToday
                  ? 'var(--chart-bar-today)'
                  : 'var(--chart-bar)'
              }
            />
          )}
        />
      </BarChart>
    </ChartContainer>
  )
}
