import { useQuery } from '@tanstack/react-query'
import { useRef } from 'react'
import type { Eligibility } from '../../shared/constants.ts'
import { RESULTS_ID } from '../focusVolume.ts'
import { summaryQuery, useRetryFailed, volumesQuery } from '../queries.ts'
import { LoadError, Message } from './Message.tsx'
import styles from './VolumeResults.module.css'
import { VolumeTable, type OpenVolume } from './VolumeTable.tsx'

function NoVolumes({ eligibility }: { eligibility: Eligibility | null }) {
  return eligibility ? (
    <Message title={`No ${eligibility} volumes`} text="Choose another volume view to see more." />
  ) : (
    <Message title="No volumes" text="There are no volumes in this account yet." />
  )
}

function resultText(total: number | undefined) {
  if (total === undefined) return 'Loading volumes…'
  return total === 0 ? '0 volumes' : `1 - ${total} out of ${total} volumes`
}

interface VolumeResultsProps {
  eligibility: Eligibility | null
  openVolumeId: string | null
  onOpenVolume: OpenVolume
}

export function VolumeResults({ eligibility, openVolumeId, onOpenVolume }: VolumeResultsProps) {
  const cardRef = useRef<HTMLElement>(null)
  const retryFailed = useRetryFailed()
  const summary = useQuery(summaryQuery)
  const volumes = useQuery(volumesQuery(eligibility))

  // The stat cards have no room for an error, so a failed summary is reported here too.
  const error = [summary, volumes].find((query) => query.isLoadingError)?.error
  const list = summary.isPending ? undefined : volumes.data

  function retry() {
    // The Retry button is about to disappear, so keep keyboard focus nearby.
    cardRef.current?.focus()
    retryFailed()
  }

  return (
    <section
      ref={cardRef}
      id={RESULTS_ID}
      tabIndex={-1}
      className={styles.card}
      aria-label="Volume results"
      aria-busy={!list && !error}
    >
      {error ? (
        <LoadError title="Couldn't load volumes" error={error} onRetry={retry} />
      ) : list?.total === 0 ? (
        <NoVolumes eligibility={eligibility} />
      ) : (
        <VolumeTable volumes={list?.volumes} openVolumeId={openVolumeId} onOpen={onOpenVolume} />
      )}
      <p className={styles.result} role="status">
        {error ? null : resultText(list?.total)}
      </p>
    </section>
  )
}
