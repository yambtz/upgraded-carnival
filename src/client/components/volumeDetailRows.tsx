import type { ReactNode } from 'react'
import type { VolumeDetails } from '../../shared/api.ts'
import { formatDate, formatNumber, orMissing } from '../format.ts'
import { AutoscaleStatus, EligibilityBadge, InstanceId, Percent, ReviewStatus, Size } from './values.tsx'

/** The details shown for one volume, and side by side when comparing two. */
export const VOLUME_DETAIL_ROWS: {
  label: string
  render: (volume: VolumeDetails) => ReactNode
}[] = [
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
  { label: 'Planned action', render: (v) => v.plannedAction ?? 'No plan recorded' },
]
