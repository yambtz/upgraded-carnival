import type { VolumeRow } from '../../shared/api.ts'
import { volumeButtonId } from '../focus.ts'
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

/** What the user can do with a volume in the table, and which ones they have. */
export interface VolumeTableActions {
  /** The volume shown in the drawer, if any. */
  openVolumeId: string | null
  onOpenVolume: (volumeId: string) => void
  /** Volumes picked for comparison, at most two. */
  selectedIds: string[]
  onToggleSelected: (volumeId: string) => void
}

function Row({ volume, ...actions }: VolumeTableActions & { volume: VolumeRow }) {
  const { openVolumeId, onOpenVolume, selectedIds, onToggleSelected } = actions
  const isOpen = volume.id === openVolumeId
  const isSelected = selectedIds.includes(volume.id)
  return (
    <tr className={isOpen ? styles.open : undefined}>
      <td>
        <div className={styles.volume}>
          <input
            type="checkbox"
            className={styles.select}
            aria-label={`Select ${volume.id} to compare`}
            checked={isSelected}
            disabled={!isSelected && selectedIds.length === 2}
            onChange={() => onToggleSelected(volume.id)}
          />
          <div>
            <button
              type="button"
              id={volumeButtonId(volume.id)}
              className={styles.volumeId}
              aria-haspopup="dialog"
              aria-current={isOpen || undefined}
              onClick={() => onOpenVolume(volume.id)}
            >
              {volume.id}
            </button>
            <div className={styles.name}>{volume.name ?? 'No Name tag'}</div>
          </div>
        </div>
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
        {volume.reviewed && (
          <div className={styles.plan}>
            {volume.plannedAction ? `Plan: ${volume.plannedAction}` : 'No plan recorded'}
          </div>
        )}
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

interface VolumeTableProps extends VolumeTableActions {
  /** Undefined while loading, which shows skeleton rows. */
  volumes: VolumeRow[] | undefined
}

export function VolumeTable({ volumes, ...actions }: VolumeTableProps) {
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
            ? volumes.map((volume) => <Row key={volume.id} volume={volume} {...actions} />)
            : Array.from({ length: SKELETON_ROWS }, (_, i) => <SkeletonRow key={i} />)}
        </tbody>
      </table>
    </div>
  )
}
