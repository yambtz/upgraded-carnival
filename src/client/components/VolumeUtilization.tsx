import { useQueries } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { DEFAULT_RANGE, type Range } from '../../shared/constants.ts'
import { useRetryFailed, volumeUtilizationQuery } from '../queries.ts'
import { LoadError } from './Message.tsx'
import { RangeSelect } from './Select.tsx'
import { UtilizationCharts, type ChartSeries } from './UtilizationCharts.tsx'
import styles from './VolumeUtilization.module.css'

const PANEL_HEIGHT = 160
const COMPARISON_PANEL_HEIGHT = 190

/** Charts one volume, or several on the same axes. */
export function VolumeUtilization({ volumeIds }: { volumeIds: string[] }) {
  const [range, setRange] = useState<Range>(DEFAULT_RANGE)
  const sectionRef = useRef<HTMLElement>(null)
  const retryFailed = useRetryFailed()
  const results = useQueries({ queries: volumeIds.map((id) => volumeUtilizationQuery(id, range)) })

  const error = results.find((result) => result.isLoadingError)?.error
  const loaded = results.flatMap(({ data }, index): ChartSeries[] =>
    data ? [{ label: volumeIds[index], samples: data.samples }] : [],
  )
  const series = loaded.length === volumeIds.length ? loaded : undefined

  function retry() {
    // The Retry button is about to disappear, so keep keyboard focus nearby.
    sectionRef.current?.focus()
    retryFailed()
  }

  return (
    <section
      ref={sectionRef}
      tabIndex={-1}
      className={styles.section}
      aria-label="Volume utilization over time"
      aria-busy={!series && !error}
    >
      <div className={styles.header}>
        <h3>Utilization over time</h3>
        <RangeSelect label="Volume time range" value={range} onChange={setRange} />
      </div>
      {error ? (
        <LoadError title="Couldn't load utilization" error={error} onRetry={retry} />
      ) : (
        <div className={styles.panels}>
          <UtilizationCharts
            series={series}
            height={volumeIds.length > 1 ? COMPARISON_PANEL_HEIGHT : PANEL_HEIGHT}
          />
        </div>
      )}
    </section>
  )
}
