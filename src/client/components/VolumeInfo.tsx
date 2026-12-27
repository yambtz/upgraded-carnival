import type { ReactNode } from 'react'
import type { VolumeDetails } from '../../shared/api.ts'
import { formatDate, formatNumber, orMissing } from '../format.ts'
import { AutoscaleStatus, EligibilityBadge, InstanceId, Percent, ReviewStatus, Size } from './values.tsx'
import styles from './VolumeInfo.module.css'

const DETAILS: { label: string; render: (volume: VolumeDetails) => ReactNode }[] = [
  { label: 'Volume ID', render: (v) => v.id },
  { label: 'Instance ID', render: (v) => <InstanceId id={v.instanceId} /> },
  { label: 'Region', render: (v) => v.region },
  { label: 'Volume Type', render: (v) => v.volumeType },
  { label: 'State', render: (v) => v.state },
  { label: 'Last attached (UTC)', render: (v) => orMissing(v.lastAttached, formatDate) },
  { label: 'Utilization', render: (v) => <Percent value={v.utilizationPct} /> },
  { label: 'Used', render: (v) => <Size gib={v.usedGiB} /> },
  { label: 'Current Size', render: (v) => <Size gib={v.currentSizeGiB} /> },
  { label: 'Original Size', render: (v) => <Size gib={v.originalSizeGiB} /> },
  { label: 'IOPS', render: (v) => orMissing(v.iops, formatNumber) },
  { label: 'Throughput', render: (v) => orMissing(v.throughputMiBps, formatNumber) },
  { label: 'Cluster', render: (v) => orMissing(v.cluster) },
  { label: 'Node Group', render: (v) => orMissing(v.nodeGroup) },
  { label: 'Eligibility', render: (v) => <EligibilityBadge eligibility={v.eligibility} /> },
  { label: 'AutoScale status', render: (v) => <AutoscaleStatus status={v.autoscaleStatus} /> },
  { label: 'Review status', render: (v) => <ReviewStatus reviewed={v.reviewed} /> },
]

/** Shows skeleton values while `volume` is undefined. */
export function VolumeInfo({ volume }: { volume: VolumeDetails | undefined }) {
  return (
    <>
      <dl className={styles.details}>
        {DETAILS.map(({ label, render }) => (
          <div key={label} className={styles.row}>
            <dt>{label}</dt>
            <dd>{volume ? render(volume) : <span className={`skeleton ${styles.placeholder}`} />}</dd>
          </div>
        ))}
      </dl>
      {volume && (
        <>
          <section className={styles.section}>
            <h3>Eligibility notes</h3>
            {volume.eligibilityNotes.length === 0 ? (
              <p className={styles.empty}>No notes</p>
            ) : (
              <ul className={styles.notes}>
                {volume.eligibilityNotes.map((note) => (
                  <li key={note.title}>
                    <strong>{note.title}</strong>
                    <span>{note.detail}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className={styles.section}>
            <h3>
              Volume tags <span className={styles.count}>{volume.tags.length}</span>
            </h3>
            {volume.tags.length === 0 ? (
              <p className={styles.empty}>No tags</p>
            ) : (
              <dl className={styles.details}>
                {volume.tags.map((tag) => (
                  <div key={tag.key} className={styles.row}>
                    <dt>{tag.key}</dt>
                    <dd>{tag.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        </>
      )}
    </>
  )
}
