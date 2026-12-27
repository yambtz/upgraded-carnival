import { ListFilter } from 'lucide-react'
import { useState } from 'react'
import type { Eligibility } from '../shared/constants.ts'
import { FailedSaves } from './components/FailedSaves.tsx'
import { FleetUtilization } from './components/FleetUtilization.tsx'
import { StatCards } from './components/StatCards.tsx'
import { VolumeDrawer } from './components/VolumeDrawer.tsx'
import { VolumeResults } from './components/VolumeResults.tsx'
import { VolumeViewSelect } from './components/VolumeViewSelect.tsx'
import { focusVolume } from './focusVolume.ts'
import type { FailedSave } from './queries.ts'
import styles from './VolumeReviewPage.module.css'

export function VolumeReviewPage() {
  const [eligibility, setEligibility] = useState<Eligibility | null>(null)
  const [openVolumeId, setOpenVolumeId] = useState<string | null>(null)
  const [failedSaves, setFailedSaves] = useState<FailedSave[]>([])

  function forgetFailedSave(volumeId: string | null) {
    setFailedSaves((saves) => saves.filter((save) => save.volumeId !== volumeId))
  }

  function showVolume(volumeId: string | null) {
    if (volumeId === openVolumeId) return
    // Leaving a volume discards its unsaved note, including one brought back to retry.
    forgetFailedSave(openVolumeId)
    setOpenVolumeId(volumeId)
  }

  return (
    <>
      <FailedSaves
        failedSaves={failedSaves.filter((save) => save.volumeId !== openVolumeId)}
        onOpen={showVolume}
        onDismiss={(volumeId) => {
          forgetFailedSave(volumeId)
          focusVolume(volumeId)
        }}
      />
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
        <VolumeResults
          eligibility={eligibility}
          openVolumeId={openVolumeId}
          onOpenVolume={showVolume}
        />
        <p className={styles.footnote}>
          Reviews don't change a volume's eligibility or AutoScale status, or anything in AWS.
        </p>
      </div>

      {openVolumeId && (
        <VolumeDrawer
          volumeId={openVolumeId}
          failedSave={failedSaves.find((save) => save.volumeId === openVolumeId)}
          onFailedAfterLeaving={(failedSave) =>
            setFailedSaves((saves) => [
              ...saves.filter((save) => save.volumeId !== failedSave.volumeId),
              failedSave,
            ])
          }
          onClose={() => showVolume(null)}
        />
      )}
    </>
  )
}
