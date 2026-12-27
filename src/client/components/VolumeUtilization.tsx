import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { DEFAULT_RANGE, type Range } from '../../shared/constants.ts'
import { useRetryFailed, volumeUtilizationQuery } from '../queries.ts'
import { LoadError } from './Message.tsx'
import { RangeSelect } from './Select.tsx'
import { UtilizationCharts } from './UtilizationCharts.tsx'
import styles from './VolumeUtilization.module.css'

const PANEL_HEIGHT = 160

export function VolumeUtilization({ volumeId }: { volumeId: string }) {
  const [range, setRange] = useState<Range>(DEFAULT_RANGE)
  const sectionRef = useRef<HTMLElement>(null)
  const retryFailed = useRetryFailed()
  const { data, error, isLoadingError } = useQuery(volumeUtilizationQuery(volumeId, range))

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
      aria-labelledby="volume-utilization"
      aria-busy={!data && !isLoadingError}
    >
      <div className={styles.header}>
        <h3 id="volume-utilization">Utilization over time</h3>
        <RangeSelect label="Volume time range" value={range} onChange={setRange} />
      </div>
      {isLoadingError ? (
        <LoadError title="Couldn't load utilization" error={error} onRetry={retry} />
      ) : (
        <div className={styles.panels}>
          <UtilizationCharts samples={data?.samples} height={PANEL_HEIGHT} />
        </div>
      )}
    </section>
  )
}
