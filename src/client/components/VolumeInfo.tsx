import type { VolumeDetails } from '../../shared/api.ts'
import { VOLUME_DETAIL_ROWS } from './volumeDetailRows.tsx'
import styles from './VolumeInfo.module.css'

/** Shows skeleton values while `volume` is undefined. */
export function VolumeInfo({ volume }: { volume: VolumeDetails | undefined }) {
  return (
    <>
      <dl className={styles.details}>
        {VOLUME_DETAIL_ROWS.map(({ label, render }) => (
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
