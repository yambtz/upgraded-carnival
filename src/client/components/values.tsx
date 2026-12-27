import { Check, Info } from 'lucide-react'
import type { Eligibility } from '../../shared/constants.ts'
import { formatNumber, formatPercent } from '../format.ts'
import styles from './values.module.css'

const MISSING = 'N/A'

export function Size({ gib }: { gib: number | null }) {
  if (gib === null) return MISSING
  return (
    <>
      {formatNumber(gib)} <span className={styles.unit}>GiB</span>
    </>
  )
}

export function Percent({ value }: { value: number | null }) {
  return value === null ? MISSING : formatPercent(value)
}

export function InstanceId({ id }: { id: string | null }) {
  return id === null ? MISSING : <span className={styles.chip}>{id}</span>
}

const BADGE_CLASS: Record<Eligibility, string> = {
  Supported: styles.supported,
  'Pending Setup': styles.pending,
  Unsupported: styles.unsupported,
}

export function EligibilityBadge({ eligibility }: { eligibility: Eligibility }) {
  return <span className={`${styles.badge} ${BADGE_CLASS[eligibility]}`}>{eligibility}</span>
}

export function AutoscaleStatus({ status }: { status: string }) {
  return (
    <span className={styles.withIcon}>
      {status}
      <Info size={14} className={styles.infoIcon} aria-hidden />
    </span>
  )
}

export function ReviewStatus({ reviewed }: { reviewed: boolean }) {
  return reviewed ? (
    <span className={`${styles.withIcon} ${styles.reviewed}`}>
      <Check size={16} aria-hidden />
      Reviewed
    </span>
  ) : (
    <span className={styles.needsReview}>Needs review</span>
  )
}
