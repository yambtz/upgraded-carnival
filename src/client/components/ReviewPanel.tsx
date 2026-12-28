import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { VolumeDetails } from '../../shared/api.ts'
import { NOTE_MAX_LENGTH } from '../../shared/constants.ts'
import {
  ApiError,
  useSaveReview,
  type FailedPlan,
  type FailedReview,
  type FailedSave,
} from '../queries.ts'
import { PlannedActionSelect } from './PlannedActionSelect.tsx'
import styles from './ReviewPanel.module.css'
import { SavedReview } from './SavedReview.tsx'

/** Moves focus only when the focused element has gone, so it never interrupts the user. */
function focusIfLost(element: HTMLElement | null) {
  if (document.activeElement === document.body) element?.focus()
}

interface ReviewPanelProps {
  volume: VolumeDetails
  /** An earlier save to pick up again, with its note and error. */
  failedReview: FailedReview | undefined
  failedPlan: FailedPlan | undefined
  onFailedAfterLeaving: (failedSave: FailedSave) => void
}

/** The drawer's footer: a form to review the volume once, then the saved review and a plan. */
export function ReviewPanel(props: ReviewPanelProps) {
  const { volume, failedReview, failedPlan, onFailedAfterLeaving } = props
  const [note, setNote] = useState(failedReview?.note ?? '')
  const [earlierError, setEarlierError] = useState(failedReview?.error ?? null)
  const panelRef = useRef<HTMLElement>(null)
  const noteRef = useRef<HTMLTextAreaElement>(null)
  const wasReviewed = useRef(volume.reviewed)
  const { save, isSaving, error: saveError, clearError } = useSaveReview(
    volume.id,
    onFailedAfterLeaving,
  )

  const error = saveError ?? earlierError
  const isInvalid = error instanceof ApiError && error.status === 400
  const draft = note.trim()
  // Counts characters the way the server does, so an emoji is one and not two.
  const draftLength = [...draft].length

  useEffect(() => {
    // The form, and any focus in it, has just been replaced by the saved review.
    if (volume.reviewed && !wasReviewed.current) focusIfLost(panelRef.current)
    wasReviewed.current = volume.reviewed
  }, [volume.reviewed])

  useEffect(() => {
    if (failedReview) focusIfLost(noteRef.current)
  }, [failedReview])

  function submit(event: FormEvent) {
    event.preventDefault()
    setEarlierError(null)
    save({ note })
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
          <PlannedActionSelect
            volume={volume}
            failedPlan={failedPlan}
            onFailedAfterLeaving={onFailedAfterLeaving}
          />
        </>
      ) : (
        <form onSubmit={submit} noValidate>
          <div className={styles.labelRow}>
            <label htmlFor="review-note">Review note</label>
            <span className={draftLength > NOTE_MAX_LENGTH ? styles.over : styles.count}>
              {draftLength} / {NOTE_MAX_LENGTH}
            </span>
          </div>
          <textarea
            ref={noteRef}
            id="review-note"
            className={styles.input}
            rows={3}
            value={note}
            readOnly={isSaving}
            aria-invalid={isInvalid}
            aria-describedby={error ? 'review-error review-hint' : 'review-hint'}
            onChange={(event) => {
              setNote(event.target.value)
              setEarlierError(null)
              if (saveError) clearError()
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
