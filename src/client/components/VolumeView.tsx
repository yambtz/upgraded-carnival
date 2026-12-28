import { useQuery } from '@tanstack/react-query'
import { volumeQuery, type FailedSave } from '../queries.ts'
import { DrawerBody, DrawerHeader } from './Drawer.tsx'
import { ReviewPanel } from './ReviewPanel.tsx'
import { VolumeInfo } from './VolumeInfo.tsx'
import { VolumeUtilization } from './VolumeUtilization.tsx'

interface VolumeViewProps {
  volumeId: string
  /** An earlier save for this volume that failed after the user had left. */
  failedSave: FailedSave | undefined
  onFailedAfterLeaving: (failedSave: FailedSave) => void
}

/** The drawer's contents for one volume. */
export function VolumeView({ volumeId, failedSave, onFailedAfterLeaving }: VolumeViewProps) {
  const { data: volume, error, isLoadingError } = useQuery(volumeQuery(volumeId))
  const failedReview = failedSave?.type === 'review' ? failedSave : undefined
  const failedPlan = failedSave?.type === 'plan' ? failedSave : undefined

  return (
    <>
      <DrawerHeader title={volumeId} description={volume ? (volume.name ?? 'No Name tag') : ''} />
      <DrawerBody
        label="Volume details"
        isLoading={!volume && !isLoadingError}
        error={isLoadingError ? error : null}
        errorTitle="Couldn't load this volume"
      >
        <VolumeInfo volume={volume} />
        <VolumeUtilization volumeIds={[volumeId]} />
      </DrawerBody>
      {volume && (
        <ReviewPanel
          // Starts over with the kept note if its save fails after the volume is reopened.
          key={failedReview ? 'retry' : 'new'}
          volume={volume}
          failedReview={failedReview}
          failedPlan={failedPlan}
          onFailedAfterLeaving={onFailedAfterLeaving}
        />
      )}
    </>
  )
}
