import { ListFilter } from 'lucide-react'
import { useState } from 'react'
import type { Eligibility } from '../shared/constants.ts'
import { FleetUtilization } from './components/FleetUtilization.tsx'
import { StatCards } from './components/StatCards.tsx'
import { VolumeResults } from './components/VolumeResults.tsx'
import { VolumeViewSelect } from './components/VolumeViewSelect.tsx'
import styles from './VolumeReviewPage.module.css'

export function VolumeReviewPage() {
  const [eligibility, setEligibility] = useState<Eligibility | null>(null)

  return (
    <>
      <StatCards />
      <FleetUtilization />

      <div className={styles.tabs}>
        <h2 className={styles.tab}>Volume Review</h2>
      </div>

      <div className={styles.toolbar}>
        <VolumeViewSelect value={eligibility} onChange={setEligibility} />
        <button type="button" className={styles.filters} disabled>
          <ListFilter size={16} aria-hidden />
          Filters
        </button>
      </div>

      <div className={styles.results}>
        <VolumeResults eligibility={eligibility} />
        <p className={styles.footnote}>
          Reviews don't change a volume's eligibility or AutoScale status, or anything in AWS.
        </p>
      </div>
    </>
  )
}
