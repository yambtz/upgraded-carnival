import * as Dialog from '@radix-ui/react-dialog'
import { useQuery } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { Fragment, useRef, useState, type RefObject } from 'react'
import { useRetryFailed, volumeQuery } from '../queries.ts'
import { LoadError } from './Message.tsx'
import { ReviewPanel } from './ReviewPanel.tsx'
import styles from './VolumeDrawer.module.css'
import { VolumeInfo } from './VolumeInfo.tsx'
import { VolumeUtilization } from './VolumeUtilization.tsx'

interface VolumeDrawerProps {
  volumeId: string
  onClose: () => void
  /** The control that opened the drawer, focused again when it closes. */
  openerRef: RefObject<HTMLElement | null>
}

/**
 * The page stays usable behind the drawer, so another Volume ID swaps its contents.
 * On narrow windows the drawer covers most of the page, so there it's modal.
 */
export function VolumeDrawer({ volumeId, onClose, openerRef }: VolumeDrawerProps) {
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
            openerRef.current?.focus()
          }}
        >
          <header className={styles.header}>
            <div>
              <Dialog.Title className={styles.title}>{volumeId}</Dialog.Title>
              <Dialog.Description className={styles.name}>
                {volume && (volume.name ?? 'No Name tag')}
              </Dialog.Description>
            </div>
            <Dialog.Close className={styles.close} aria-label="Close">
              <X size={20} aria-hidden />
            </Dialog.Close>
          </header>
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
            {volume && <ReviewPanel volume={volume} />}
          </Fragment>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
