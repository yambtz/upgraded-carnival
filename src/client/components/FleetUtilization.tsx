import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { DEFAULT_RANGE, type Range } from '../../shared/constants.ts'
import { fleetUtilizationQuery, summaryQuery, useRetryFailed } from '../queries.ts'
import { ChartPanel } from './ChartPanel.tsx'
import styles from './FleetUtilization.module.css'
import { LoadError } from './Message.tsx'
import { RangeSelect } from './Select.tsx'

const PANEL_HEIGHT = 180

export function FleetUtilization() {
  const [range, setRange] = useState<Range>(DEFAULT_RANGE)
  const sectionRef = useRef<HTMLElement>(null)
  const retryFailed = useRetryFailed()
  const { data: utilization, error, isLoadingError } = useQuery(fleetUtilizationQuery(range))
  const summary = useQuery(summaryQuery)

  // The table already shows an error with Retry in this case, and one is enough.
  if (isLoadingError && summary.isLoadingError) return null

  function retry() {
    // The Retry button is about to disappear, so keep keyboard focus nearby.
    sectionRef.current?.focus()
    retryFailed()
  }

  function coverage() {
    if (isLoadingError) return 'Utilization data is unavailable'
    if (!utilization) return 'Loading utilization data…'
    const { volumesCovered, totalVolumes } = utilization
    return `${volumesCovered} of ${totalVolumes} volumes with utilization data`
  }

  return (
    <section
      ref={sectionRef}
      tabIndex={-1}
      className={styles.section}
      aria-labelledby="fleet-utilization"
      aria-busy={!utilization && !isLoadingError}
    >
      <div className={styles.header}>
        <div>
          <h2 id="fleet-utilization">Utilization over time</h2>
          <p className={styles.note}>{coverage()}</p>
        </div>
        <RangeSelect label="Fleet time range" value={range} onChange={setRange} />
      </div>
      {isLoadingError ? (
        <LoadError title="Couldn't load utilization" error={error} onRetry={retry} />
      ) : (
        <div className={styles.panels}>
          <ChartPanel metric="utilization" samples={utilization?.points} height={PANEL_HEIGHT} />
          <ChartPanel metric="usage" samples={utilization?.points} height={PANEL_HEIGHT} />
        </div>
      )}
    </section>
  )
}
