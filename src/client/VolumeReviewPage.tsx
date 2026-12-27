import { useQuery } from '@tanstack/react-query'
import { ChevronDown, ListFilter } from 'lucide-react'
import { useState } from 'react'
import type { SummaryResponse } from '../shared/api.ts'
import { ELIGIBILITIES, type Eligibility } from '../shared/constants.ts'
import { StatCards } from './components/StatCards.tsx'
import { VolumeResults } from './components/VolumeResults.tsx'
import { summaryQuery, volumesQuery } from './queries.ts'
import styles from './VolumeReviewPage.module.css'

const ALL = 'All Volumes'

function VolumeViewSelect(props: {
  value: Eligibility | null
  summary: SummaryResponse | undefined
  onChange: (value: Eligibility | null) => void
}) {
  const { value, summary, onChange } = props
  const label = (name: string, count: number | undefined) =>
    count === undefined ? name : `${name} (${count})`

  return (
    <>
      <label htmlFor="volume-view" className={styles.filterLabel}>
        Volume view
      </label>
      <span className={styles.select}>
        <select
          id="volume-view"
          value={value ?? ALL}
          onChange={(event) =>
            onChange(ELIGIBILITIES.find((option) => option === event.target.value) ?? null)
          }
        >
          <option value={ALL}>{label(ALL, summary?.total)}</option>
          {ELIGIBILITIES.map((option) => (
            <option key={option} value={option}>
              {label(option, summary?.byEligibility[option])}
            </option>
          ))}
        </select>
        <ChevronDown size={16} aria-hidden />
      </span>
    </>
  )
}

export function VolumeReviewPage() {
  const [eligibility, setEligibility] = useState<Eligibility | null>(null)
  const summary = useQuery(summaryQuery)
  const volumes = useQuery(volumesQuery(eligibility))

  // The page loads and fails as one: any missing part shows the shared state.
  const queries = [summary, volumes]
  const failed = queries.filter((query) => query.isLoadingError)
  const loading = queries.some((query) => query.isPending)

  return (
    <>
      <StatCards summary={summary.data} />

      <div className={styles.tabs}>
        <h2 className={styles.tab}>Volume Review</h2>
      </div>

      <div className={styles.toolbar}>
        <VolumeViewSelect value={eligibility} summary={summary.data} onChange={setEligibility} />
        <button type="button" className={styles.filters} disabled>
          <ListFilter size={16} aria-hidden />
          Filters
        </button>
      </div>

      <div className={styles.results}>
        <VolumeResults
          list={loading ? undefined : volumes.data}
          error={failed[0]?.error ?? null}
          eligibility={eligibility}
          onRetry={() => failed.forEach((query) => void query.refetch())}
        />
        <p className={styles.footnote}>
          Reviews don't change a volume's eligibility or AutoScale status, or anything in AWS.
        </p>
      </div>
    </>
  )
}
