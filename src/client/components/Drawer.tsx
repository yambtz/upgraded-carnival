import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { useRetryFailed } from '../queries.ts'
import styles from './Drawer.module.css'
import { LoadError } from './Message.tsx'

interface DrawerProps {
  /** Fits two volumes side by side, and has no description under its title. */
  isComparison: boolean
  onClose: () => void
  /** Puts focus back on the page once the drawer has closed. */
  returnFocus: () => void
  children: ReactNode
}

/**
 * The page stays usable behind the drawer, so its contents can be swapped from there.
 * On narrow windows the drawer covers most of the page, so there it's modal.
 */
export function Drawer({ isComparison, onClose, returnFocus, children }: DrawerProps) {
  const [isModal] = useState(() => window.matchMedia('(max-width: 900px)').matches)

  return (
    <Dialog.Root open modal={isModal} onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content
          className={`${styles.drawer} ${isComparison ? styles.wide : ''}`}
          {...(isComparison && { 'aria-describedby': undefined })}
          onInteractOutside={(event) => {
            if (!isModal) event.preventDefault()
          }}
          onCloseAutoFocus={(event) => {
            // Radix only returns focus to its own trigger, which we don't use.
            event.preventDefault()
            returnFocus()
          }}
        >
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export function DrawerHeader({ title, description }: { title: string; description?: string }) {
  return (
    <div className={styles.header}>
      <div>
        <Dialog.Title className={styles.title}>{title}</Dialog.Title>
        {description !== undefined && (
          <Dialog.Description className={styles.description}>{description}</Dialog.Description>
        )}
      </div>
      <Dialog.Close className={styles.close} aria-label="Close">
        <X size={20} aria-hidden />
      </Dialog.Close>
    </div>
  )
}

interface DrawerBodyProps {
  label: string
  isLoading: boolean
  /** Replaces the contents with the error and a Retry. */
  error: Error | null
  errorTitle: string
  children: ReactNode
}

export function DrawerBody({ label, isLoading, error, errorTitle, children }: DrawerBodyProps) {
  const bodyRef = useRef<HTMLDivElement>(null)
  const retryFailed = useRetryFailed()

  function retry() {
    // The Retry button is about to disappear, so keep keyboard focus nearby.
    bodyRef.current?.focus()
    retryFailed()
  }

  return (
    <div
      ref={bodyRef}
      className={styles.body}
      role="region"
      aria-label={label}
      aria-busy={isLoading}
      tabIndex={0}
    >
      {error ? <LoadError title={errorTitle} error={error} onRetry={retry} /> : children}
    </div>
  )
}
