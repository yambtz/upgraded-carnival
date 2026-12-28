import { ListFilter } from 'lucide-react'
import { useState } from 'react'
import type { Eligibility } from '../shared/constants.ts'
import { CompareToolbar } from './components/CompareToolbar.tsx'
import { ComparisonView } from './components/ComparisonView.tsx'
import { Drawer } from './components/Drawer.tsx'
import { FailedSaves } from './components/FailedSaves.tsx'
import { FleetUtilization } from './components/FleetUtilization.tsx'
import { StatCards } from './components/StatCards.tsx'
import { VolumeResults } from './components/VolumeResults.tsx'
import { VolumeView } from './components/VolumeView.tsx'
import { VolumeViewSelect } from './components/VolumeViewSelect.tsx'
import { focusCompareButton, focusResults, focusVolume } from './focus.ts'
import type { FailedSave } from './queries.ts'
import styles from './VolumeReviewPage.module.css'

/** A comparison shows the two selected volumes. */
type DrawerContent = { type: 'volume'; volumeId: string } | { type: 'comparison' }

export function VolumeReviewPage() {
  const [eligibility, setEligibility] = useState<Eligibility | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [drawer, setDrawer] = useState<DrawerContent | null>(null)
  const [failedSaves, setFailedSaves] = useState<FailedSave[]>([])
  const openVolumeId = drawer?.type === 'volume' ? drawer.volumeId : null

  function forgetFailedSave(volumeId: string | null) {
    setFailedSaves((saves) => saves.filter((save) => save.volumeId !== volumeId))
  }

  function show(next: DrawerContent | null) {
    // Leaving a volume discards its unsaved note, including one brought back to retry.
    if (next?.type !== 'volume' || next.volumeId !== openVolumeId) forgetFailedSave(openVolumeId)
    setDrawer(next)
  }

  function showVolume(volumeId: string) {
    show({ type: 'volume', volumeId })
  }

  function changeSelection(volumeIds: string[]) {
    setSelectedIds(volumeIds)
    if (drawer?.type === 'comparison') show(null)
  }

  function toggleSelected(volumeId: string) {
    changeSelection(
      selectedIds.includes(volumeId)
        ? selectedIds.filter((id) => id !== volumeId)
        : [...selectedIds, volumeId],
    )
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
        <CompareToolbar
          selectedCount={selectedIds.length}
          onCompare={() => show({ type: 'comparison' })}
          onClear={() => {
            changeSelection([])
            focusResults()
          }}
        />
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
          selectedIds={selectedIds}
          onToggleSelected={toggleSelected}
        />
        <p className={styles.footnote}>
          Reviews and plans don't change a volume's eligibility or AutoScale status, or anything in
          AWS.
        </p>
      </div>

      {drawer && (
        <Drawer
          isComparison={drawer.type === 'comparison'}
          onClose={() => show(null)}
          returnFocus={() =>
            drawer.type === 'volume' ? focusVolume(drawer.volumeId) : focusCompareButton()
          }
        >
          {/* A new key per volume resets the scroll position, time range and unsaved note. */}
          {drawer.type === 'volume' ? (
            <VolumeView
              key={drawer.volumeId}
              volumeId={drawer.volumeId}
              failedSave={failedSaves.find((save) => save.volumeId === drawer.volumeId)}
              onFailedAfterLeaving={(failedSave) =>
                setFailedSaves((saves) => [
                  ...saves.filter((save) => save.volumeId !== failedSave.volumeId),
                  failedSave,
                ])
              }
            />
          ) : (
            <ComparisonView volumeIds={selectedIds} />
          )}
        </Drawer>
      )}
    </>
  )
}
