import type { VolumeRow } from '../../shared/api.ts'
import { volumeButtonId } from '../focusVolume.ts'
import { AutoscaleStatus, EligibilityBadge, InstanceId, Percent, ReviewStatus, Size } from './values.tsx'
import styles from './VolumeTable.module.css'

const COLUMNS = [
  { label: 'Volume', width: '24%' },
  { label: 'Instance ID', width: '15%' },
  { label: 'Current Size', width: '11%' },
  { label: 'Utilization', width: '10%' },
  { label: 'Eligibility', width: '13%' },
  { label: 'AutoScale', width: '15%' },
  { label: 'Review status', width: '12%' },
]

const SKELETON_ROWS = 8

export type OpenVolume = (volumeId: string) => void

function Row(props: { volume: VolumeRow; isOpen: boolean; onOpen: OpenVolume }) {
  const { volume, isOpen, onOpen } = props
  return (
    <tr className={isOpen ? styles.open : undefined}>
      <td>
        <button
          type="button"
          id={volumeButtonId(volume.id)}
          className={styles.volumeId}
          aria-haspopup="dialog"
          aria-current={isOpen || undefined}
          onClick={() => onOpen(volume.id)}
        >
          {volume.id}
        </button>
        <div className={styles.name}>{volume.name ?? 'No Name tag'}</div>
      </td>
      <td>
        <InstanceId id={volume.instanceId} />
      </td>
      <td>
        <Size gib={volume.currentSizeGiB} />
      </td>
      <td>
        <Percent value={volume.utilizationPct} />
      </td>
      <td>
        <EligibilityBadge eligibility={volume.eligibility} />
      </td>
      <td>
        <AutoscaleStatus status={volume.autoscaleStatus} />
      </td>
      <td>
        <ReviewStatus reviewed={volume.reviewed} />
      </td>
    </tr>
  )
}

function SkeletonRow() {
  return (
    <tr>
      {COLUMNS.map((column) => (
        <td key={column.label}>
          <span className={`skeleton ${styles.placeholder}`} />
        </td>
      ))}
    </tr>
  )
}

interface VolumeTableProps {
  /** Undefined while loading, which shows skeleton rows. */
  volumes: VolumeRow[] | undefined
  /** The volume shown in the drawer, if any. */
  openVolumeId: string | null
  onOpen: OpenVolume
}

export function VolumeTable({ volumes, openVolumeId, onOpen }: VolumeTableProps) {
  return (
    <div className={styles.scroller} role="region" aria-label="Volumes" tabIndex={0}>
      <table className={styles.table}>
        <colgroup>
          {COLUMNS.map((column) => (
            <col key={column.label} style={{ width: column.width }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            {COLUMNS.map((column) => (
              <th key={column.label} scope="col">
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody aria-hidden={volumes === undefined}>
          {volumes
            ? volumes.map((volume) => (
                <Row
                  key={volume.id}
                  volume={volume}
                  isOpen={volume.id === openVolumeId}
                  onOpen={onOpen}
                />
              ))
            : Array.from({ length: SKELETON_ROWS }, (_, i) => <SkeletonRow key={i} />)}
        </tbody>
      </table>
    </div>
  )
}
