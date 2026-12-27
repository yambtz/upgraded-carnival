import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { UtilizationSample } from '../../shared/volume.ts'
import { formatDateTime, formatGiB, formatNumber, formatPercent, formatTime } from '../format.ts'
import styles from './UtilizationCharts.module.css'

const METRICS = {
  utilization: {
    title: 'Utilization',
    unit: '%',
    field: 'utilizationPct',
    color: '#2151f5',
    format: formatPercent,
    formatTick: formatPercent,
  },
  usage: {
    title: 'Usage',
    unit: 'GiB',
    field: 'usedGiB',
    color: '#0d2062',
    format: formatGiB,
    formatTick: formatNumber,
  },
} as const

type Metric = (typeof METRICS)[keyof typeof METRICS]

interface Point {
  time: number
  value: number
}

const HOUR = 60 * 60 * 1000
const AXIS_TEXT = { fill: '#5c6380', fontSize: 12 }

/** Labels round times only: every half hour on short ranges, every 4 hours on long ones. */
function timeTicks(points: Point[]) {
  const span = points[points.length - 1].time - points[0].time
  const step = span > 6 * HOUR ? 4 * HOUR : HOUR / 2
  return points.map((point) => point.time).filter((time) => time % step === 0)
}

function chartTextAlternative(metric: Metric, points: Point[]) {
  const values = points.map((point) => point.value)
  const first = points[0]
  const latest = points[points.length - 1]
  return (
    `${metric.title}: latest value ${metric.format(latest.value)}. ` +
    `Between ${metric.format(Math.min(...values))} and ${metric.format(Math.max(...values))} ` +
    `from ${formatDateTime(first.time)} to ${formatDateTime(latest.time)} UTC.`
  )
}

function Chart({ metric, points }: { metric: Metric; points: Point[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 120 }}>
      <LineChart
        data={points}
        margin={{ top: 8, right: 18, bottom: 0, left: 0 }}
        accessibilityLayer={false}
      >
        <CartesianGrid stroke="#f1f2f4" vertical={false} />
        <XAxis
          dataKey="time"
          type="number"
          domain={['dataMin', 'dataMax']}
          ticks={timeTicks(points)}
          tickFormatter={formatTime}
          tick={AXIS_TEXT}
          tickLine={false}
          axisLine={{ stroke: '#f1f2f4' }}
          tickMargin={6}
          height={26}
        />
        <YAxis
          domain={[0, 'auto']}
          tickCount={4}
          interval={0}
          tickFormatter={metric.formatTick}
          tick={AXIS_TEXT}
          tickLine={false}
          axisLine={false}
          width={48}
        />
        <Tooltip
          isAnimationActive={false}
          content={({ active, payload }) => {
            const point = payload?.[0]?.payload as Point | undefined
            if (!active || !point) return null
            return (
              <div className={styles.tooltip}>
                <strong>{metric.format(point.value)}</strong>
                {formatDateTime(point.time)} UTC
              </div>
            )
          }}
        />
        <Line
          dataKey="value"
          type="linear"
          stroke={metric.color}
          strokeWidth={2}
          dot={points.length === 1}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

interface ChartPanelProps {
  metric: keyof typeof METRICS
  /** Undefined while loading. */
  samples: UtilizationSample[] | undefined
  height: number
}

function ChartPanel({ metric: name, samples, height }: ChartPanelProps) {
  const metric = METRICS[name]
  const points = samples?.map((sample) => ({
    time: Date.parse(sample.at),
    value: sample[metric.field],
  }))

  return (
    <figure className={styles.panel} style={{ height }}>
      <figcaption className={styles.header}>
        <span>
          {metric.title} <span className={styles.muted}>({metric.unit})</span>
        </span>
        <span className={styles.muted}>Times in UTC</span>
      </figcaption>
      {!points ? (
        <div className={styles.body}>
          <span className={`skeleton ${styles.skeleton}`} />
        </div>
      ) : points.length === 0 ? (
        <div className={styles.body}>
          <p className={styles.empty}>No Results</p>
        </div>
      ) : (
        <div className={styles.body} role="img" aria-label={chartTextAlternative(metric, points)}>
          <Chart metric={metric} points={points} />
        </div>
      )}
    </figure>
  )
}

/** The Utilization and Usage panels, laid out by the parent. */
export function UtilizationCharts(props: Omit<ChartPanelProps, 'metric'>) {
  return (
    <>
      <ChartPanel metric="utilization" {...props} />
      <ChartPanel metric="usage" {...props} />
    </>
  )
}
