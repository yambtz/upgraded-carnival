import { COMPARE_BUTTON_ID } from '../focus.ts'
import styles from './CompareToolbar.module.css'

interface CompareToolbarProps {
  selectedCount: number
  onCompare: () => void
  onClear: () => void
}

/** Appears next to the filter once a volume is selected, and stays when the filter changes. */
export function CompareToolbar({ selectedCount, onCompare, onClear }: CompareToolbarProps) {
  return (
    <div className={styles.toolbar}>
      <span role="status" className={selectedCount > 0 ? styles.count : undefined}>
        {selectedCount > 0 && `${selectedCount} of 2 selected`}
      </span>
      {selectedCount > 0 && (
        <>
          <button
            type="button"
            id={COMPARE_BUTTON_ID}
            className={styles.compare}
            disabled={selectedCount < 2}
            aria-haspopup="dialog"
            onClick={onCompare}
          >
            Compare
          </button>
          <button type="button" className={styles.clear} onClick={onClear}>
            Clear
          </button>
        </>
      )}
    </div>
  )
}
