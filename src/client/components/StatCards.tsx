import { useQuery } from '@tanstack/react-query'
import { summaryQuery } from '../queries.ts'
import styles from './StatCards.module.css'

function StatCard(props: { label: string; caption: string; value: number | undefined }) {
  return (
    <div className={styles.card}>
      <p className={styles.label}>{props.label}</p>
      <p className={styles.value}>
        {props.value?.toLocaleString('en-US') ?? (
          <>
            <span aria-hidden>—</span>
            <span className="visually-hidden">Not available</span>
          </>
        )}
      </p>
      <p className={styles.caption}>{props.caption}</p>
    </div>
  )
}

export function StatCards() {
  const { data: summary } = useQuery(summaryQuery)
  return (
    <div className={styles.cards}>
      <StatCard label="Total volumes" caption="All volumes in account" value={summary?.total} />
      <StatCard
        label="Needs review"
        caption="Volumes without a saved review"
        value={summary?.needsReview}
      />
    </div>
  )
}
