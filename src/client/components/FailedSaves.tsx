import type { FailedSave } from '../queries.ts'
import styles from './FailedSaves.module.css'

interface FailedSavesProps {
  failedSaves: FailedSave[]
  onOpen: (volumeId: string) => void
  onDismiss: (volumeId: string) => void
}

/** Reports reviews and plans that failed to save after the user had moved on. */
export function FailedSaves({ failedSaves, onOpen, onDismiss }: FailedSavesProps) {
  if (failedSaves.length === 0) return null
  return (
    <div className={styles.list}>
      {failedSaves.map(({ type, volumeId, error }) => (
        <div key={volumeId} className={styles.message} role="alert">
          <p>
            Your {type === 'review' ? 'review of' : 'plan for'} <strong>{volumeId}</strong> wasn't saved. {error.message}
          </p>
          <button type="button" onClick={() => onOpen(volumeId)}>
            Open and retry
          </button>
          <button type="button" onClick={() => onDismiss(volumeId)}>
            {type === 'review' ? 'Discard note' : 'Dismiss'}
          </button>
        </div>
      ))}
    </div>
  )
}
