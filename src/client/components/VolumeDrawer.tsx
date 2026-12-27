import * as Dialog from '@radix-ui/react-dialog'
import { useQuery } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { Fragment, useRef, useState } from 'react'
import { focusVolume } from '../focusVolume.ts'
import { useRetryFailed, volumeQuery, type FailedSave } from '../queries.ts'
import { LoadError } from './Message.tsx'
import { ReviewPanel } from './ReviewPanel.tsx'
import styles from './VolumeDrawer.module.css'
import { VolumeInfo } from './VolumeInfo.tsx'
import { VolumeUtilization } from './VolumeUtilization.tsx'

interface VolumeDrawerProps {
  volumeId: string
  /** An earlier save of this volume's review that failed after the user had left. */
  failedSave: FailedSave | undefined
  onFailedAfterLeaving: (failedSave: FailedSave) => void
  onClose: () => void
}

/**
 * The page stays usable behind the drawer, so another Volume ID swaps its contents.
 * On narrow windows the drawer covers most of the page, so there it's modal.
 */
export function VolumeDrawer(props: VolumeDrawerProps) {
  const { volumeId, failedSave, onFailedAfterLeaving, onClose } = props
  const [isModal] = useState(() => window.matchMedia('(max-width: 900px)').matches)
  const bodyRef = useRef<HTMLDivElement>(null)
  const retryFailed = useRetryFailed()
  const { data: volume, error, isLoadingError } = useQuery(volumeQuery(volumeId))

  function retry() {
    // The Retry button is about to disappear, so keep keyboard focus nearby.
    bodyRef.current?.focus()
    retryFailed()
  }

  return (
    <Dialog.Root open modal={isModal} onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content
          className={styles.drawer}
          onInteractOutside={(event) => {
            if (!isModal) event.preventDefault()
          }}
          onCloseAutoFocus={(event) => {
            // Radix only returns focus to its own trigger, which we don't use.
            event.preventDefault()
            focusVolume(volumeId)
          }}
        >
          <div className={styles.header}>
            <div>
              <Dialog.Title className={styles.title}>{volumeId}</Dialog.Title>
              <Dialog.Description className={styles.name}>
                {volume && (volume.name ?? 'No Name tag')}
              </Dialog.Description>
            </div>
            <Dialog.Close className={styles.close} aria-label="Close">
              <X size={20} aria-hidden />
            </Dialog.Close>
          </div>
          {/* A new key per volume resets the scroll position, time range and unsaved note. */}
          <Fragment key={volumeId}>
            <div
              ref={bodyRef}
              className={styles.body}
              role="region"
              aria-label="Volume details"
              aria-busy={!volume && !isLoadingError}
              tabIndex={0}
            >
              {isLoadingError ? (
                <LoadError title="Couldn't load this volume" error={error} onRetry={retry} />
              ) : (
                <>
                  <VolumeInfo volume={volume} />
                  <VolumeUtilization volumeId={volumeId} />
                </>
              )}
            </div>
            {volume && (
              <ReviewPanel
                // Starts over with the kept note if its save fails after the volume is reopened.
                key={failedSave ? 'retry' : 'new'}
                volume={volume}
                failedSave={failedSave}
                onFailedAfterLeaving={onFailedAfterLeaving}
              />
            )}
          </Fragment>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
