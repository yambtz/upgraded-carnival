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

/** When comparing, a line's color stands for its volume. Dashes tell them apart without color. */
const COMPARISON_LINES = [
  { stroke: '#2151f5', strokeDasharray: undefined },
  { stroke: '#0d2062', strokeDasharray: '5 4' },
]

/** One line on each chart. */
export interface ChartSeries {
  /** Names the line when there is more than one. */
  label?: string
  samples: UtilizationSample[]
}

/** One moment on the time axis, with each series' value if it has a sample then. */
interface Point {
  time: number
  values: (number | undefined)[]
}

function toPoints(metric: Metric, series: ChartSeries[]): Point[] {
  const byTime = new Map<number, Point>()
  series.forEach(({ samples }, index) => {
    for (const sample of samples) {
      const time = Date.parse(sample.at)
      const point = byTime.get(time) ?? { time, values: series.map(() => undefined) }
      point.values[index] = sample[metric.field]
      byTime.set(time, point)
    }
  })
  return [...byTime.values()].sort((a, b) => a.time - b.time)
}

const HOUR = 60 * 60 * 1000
const AXIS_TEXT = { fill: '#5c6380', fontSize: 12 }

/** Labels round times only: every half hour on short ranges, every 4 hours on long ones. */
function timeTicks(points: Point[]) {
  const span = points[points.length - 1].time - points[0].time
  const step = span > 6 * HOUR ? 4 * HOUR : HOUR / 2
  return points.map((point) => point.time).filter((time) => time % step === 0)
}

function chartTextAlternative(metric: Metric, series: ChartSeries[]) {
  return series
    .map(({ label, samples }) => {
      const name = series.length > 1 ? `${metric.title}, ${label}` : metric.title
      if (samples.length === 0) return `${name}: no data.`
      const values = samples.map((sample) => sample[metric.field])
      return (
        `${name}: latest value ${metric.format(values[values.length - 1])}. ` +
        `Between ${metric.format(Math.min(...values))} and ${metric.format(Math.max(...values))} ` +
        `from ${formatDateTime(samples[0].at)} to ${formatDateTime(samples[samples.length - 1].at)} UTC.`
      )
    })
    .join(' ')
}

/** A sample of a volume's line, to connect its name to the charts. */
export function LineKey({ index }: { index: number }) {
  return (
    <svg width="18" height="8" aria-hidden className={styles.lineKey}>
      <line x1="1" x2="17" y1="4" y2="4" strokeWidth="2" {...COMPARISON_LINES[index]} />
    </svg>
  )
}

interface ChartProps {
  metric: Metric
  series: ChartSeries[]
  points: Point[]
}

function Chart({ metric, series, points }: ChartProps) {
  const isComparison = series.length > 1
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
                {point.values.map((value, index) => (
                  <div key={series[index].label ?? index} className={styles.tooltipValue}>
                    {isComparison && <LineKey index={index} />}
                    <strong>{value === undefined ? 'No data' : metric.format(value)}</strong>
                    {isComparison && series[index].label}
                  </div>
                ))}
                {formatDateTime(point.time)} UTC
              </div>
            )
          }}
        />
        {series.map(({ label, samples }, index) => (
          <Line
            key={label ?? index}
            dataKey={(point: Point) => point.values[index]}
            type="linear"
            strokeWidth={2}
            {...(isComparison ? COMPARISON_LINES[index] : { stroke: metric.color })}
            dot={samples.length === 1}
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}

interface ChartPanelProps {
  metric: keyof typeof METRICS
  /** Undefined while loading. */
  series: ChartSeries[] | undefined
  height: number
}

function ChartPanel({ metric: name, series, height }: ChartPanelProps) {
  const metric = METRICS[name]
  const points = series && toPoints(metric, series)

  return (
    <figure className={styles.panel} style={{ height }}>
      <figcaption className={styles.header}>
        <span>
          {metric.title} <span className={styles.muted}>({metric.unit})</span>
        </span>
        <span className={styles.muted}>Times in UTC</span>
      </figcaption>
      {series && series.length > 1 && (
        <ul className={styles.legend}>
          {series.map(({ label, samples }, index) => (
            <li key={label}>
              <LineKey index={index} />
              {label}
              {samples.length === 0 && ' (no data)'}
            </li>
          ))}
        </ul>
      )}
      {!series || !points ? (
        <div className={styles.body}>
          <span className={`skeleton ${styles.skeleton}`} />
        </div>
      ) : points.length === 0 ? (
        <div className={styles.body}>
          <p className={styles.empty}>No Results</p>
        </div>
      ) : (
        <div className={styles.body} role="img" aria-label={chartTextAlternative(metric, series)}>
          <Chart metric={metric} series={series} points={points} />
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
