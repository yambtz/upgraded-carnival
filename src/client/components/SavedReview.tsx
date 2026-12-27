import type { VolumeDetails } from '../../shared/api.ts'
import { formatDateTime, orMissing } from '../format.ts'
import styles from './SavedReview.module.css'

export function SavedReview({ volume }: { volume: VolumeDetails }) {
  return (
    <section className={styles.footer} aria-labelledby="saved-review">
      <h3 id="saved-review">Saved review</h3>
      <p className={styles.note}>{orMissing(volume.reviewNote)}</p>
      <table className={styles.record}>
        <thead>
          <tr>
            <th scope="col">Type</th>
            <th scope="col">By</th>
            <th scope="col">Start Time (UTC)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Review</td>
            <td>{orMissing(volume.reviewedBy)}</td>
            <td>{orMissing(volume.reviewedAt, formatDateTime)}</td>
          </tr>
        </tbody>
      </table>
    </section>
  )
}
