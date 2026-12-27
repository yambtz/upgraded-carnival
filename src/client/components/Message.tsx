import { TriangleAlert } from 'lucide-react'
import styles from './Message.module.css'

export function Message({ title, text }: { title: string; text: string }) {
  return (
    <div className={styles.message}>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  )
}

export function LoadError(props: { title: string; error: Error; onRetry: () => void }) {
  return (
    <div className={styles.message} role="alert">
      <TriangleAlert size={28} className={styles.errorIcon} aria-hidden />
      <h3>{props.title}</h3>
      <p>{props.error.message}</p>
      <button type="button" className={styles.retry} onClick={props.onRetry}>
        Retry
      </button>
    </div>
  )
}
