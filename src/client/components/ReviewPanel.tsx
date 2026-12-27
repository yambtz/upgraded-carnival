import { useRef, useState, type FormEvent } from 'react'
import type { VolumeDetails } from '../../shared/api.ts'
import { NOTE_MAX_LENGTH } from '../../shared/constants.ts'
import { ApiError, useSaveReview } from '../queries.ts'
import styles from './ReviewPanel.module.css'
import { SavedReview } from './SavedReview.tsx'

/** The drawer's footer: a form to review the volume once, then the saved review. */
export function ReviewPanel({ volume }: { volume: VolumeDetails }) {
  const [note, setNote] = useState('')
  const panelRef = useRef<HTMLElement>(null)
  const { save, isSaving, error, clearError } = useSaveReview(volume.id)

  const isInvalid = error instanceof ApiError && error.status === 400
  const draft = note.trim()

  function submit(event: FormEvent) {
    event.preventDefault()
    save({ note }, () => {
      // The form has gone, so keep keyboard focus here unless the user moved on.
      const active = document.activeElement
      if (active === document.body || panelRef.current?.contains(active)) panelRef.current?.focus()
    })
  }

  return (
    <section ref={panelRef} tabIndex={-1} className={styles.panel} aria-label="Review">
      {volume.reviewed ? (
        <>
          {draft && draft !== volume.reviewNote && (
            <p className={styles.conflict} role="alert">
              This volume was reviewed before your note was saved. Your note: “{draft}”
            </p>
          )}
          <SavedReview volume={volume} />
        </>
      ) : (
        <form onSubmit={submit} noValidate>
          <div className={styles.labelRow}>
            <label htmlFor="review-note">Review note</label>
            <span className={draft.length > NOTE_MAX_LENGTH ? styles.over : styles.count}>
              {draft.length} / {NOTE_MAX_LENGTH}
            </span>
          </div>
          <textarea
            id="review-note"
            className={styles.input}
            rows={3}
            value={note}
            readOnly={isSaving}
            aria-invalid={isInvalid}
            aria-describedby={error ? 'review-error review-hint' : 'review-hint'}
            onChange={(event) => {
              setNote(event.target.value)
              if (error) clearError()
            }}
          />
          {error && (
            <p id="review-error" className={styles.error} role="alert">
              {isInvalid ? error.message : `Couldn't save the review. ${error.message}`}
            </p>
          )}
          <p id="review-hint" className={styles.hint}>
            Each volume can be reviewed once. Notes can't be edited.
          </p>
          <button type="submit" className={styles.submit} aria-disabled={isSaving}>
            {isSaving ? 'Saving…' : error && !isInvalid ? 'Retry' : 'Save review'}
          </button>
        </form>
      )}
    </section>
  )
}
