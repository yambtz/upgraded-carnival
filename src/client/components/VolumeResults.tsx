import { TriangleAlert } from 'lucide-react'
import { useRef } from 'react'
import type { VolumeListResponse } from '../../shared/api.ts'
import type { Eligibility } from '../../shared/constants.ts'
import styles from './VolumeResults.module.css'
import { VolumeTable } from './VolumeTable.tsx'

function LoadError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className={styles.message} role="alert">
      <TriangleAlert size={28} className={styles.errorIcon} aria-hidden />
      <h3>Couldn't load volumes</h3>
      <p>{error.message}</p>
      <button type="button" className={styles.retry} onClick={onRetry}>
        Retry
      </button>
    </div>
  )
}

function NoVolumes({ eligibility }: { eligibility: Eligibility | null }) {
  return (
    <div className={styles.message}>
      <h3>{eligibility ? `No ${eligibility} volumes` : 'No volumes'}</h3>
      <p>
        {eligibility
          ? 'Choose another volume view to see more.'
          : 'There are no volumes in this account yet.'}
      </p>
    </div>
  )
}

function resultText(total: number | undefined) {
  if (total === undefined) return 'Loading volumes…'
  return total === 0 ? '0 volumes' : `1 - ${total} out of ${total} volumes`
}

interface VolumeResultsProps {
  /** Undefined while loading. */
  list: VolumeListResponse | undefined
  error: Error | null
  eligibility: Eligibility | null
  onRetry: () => void
}

export function VolumeResults({ list, error, eligibility, onRetry }: VolumeResultsProps) {
  const cardRef = useRef<HTMLElement>(null)

  function retry() {
    // The Retry button is about to disappear, so keep keyboard focus nearby.
    cardRef.current?.focus()
    onRetry()
  }

  return (
    <section
      ref={cardRef}
      tabIndex={-1}
      className={styles.card}
      aria-label="Volume results"
      aria-busy={!list && !error}
    >
      {error ? (
        <LoadError error={error} onRetry={retry} />
      ) : list?.total === 0 ? (
        <NoVolumes eligibility={eligibility} />
      ) : (
        <VolumeTable volumes={list?.volumes} />
      )}
      <p className={styles.result} role="status">
        {error ? null : resultText(list?.total)}
      </p>
    </section>
  )
}
