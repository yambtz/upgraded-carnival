import { plannedActionsFor, type PlannedAction } from '../../shared/constants.ts'
import type { VolumeDetails } from '../../shared/api.ts'
import { useSavePlan, type FailedPlan, type FailedSave } from '../queries.ts'
import styles from './PlannedActionSelect.module.css'
import { Select } from './Select.tsx'

const NO_PLAN = 'No plan recorded'
type Choice = PlannedAction | typeof NO_PLAN

interface PlannedActionSelectProps {
  volume: VolumeDetails
  /** An earlier save that failed after the user had left, to explain here. */
  failedPlan: FailedPlan | undefined
  onFailedAfterLeaving: (failedSave: FailedSave) => void
}

/** Records what the analyst intends to do with a reviewed volume, saving on every choice. */
export function PlannedActionSelect(props: PlannedActionSelectProps) {
  const { volume, failedPlan, onFailedAfterLeaving } = props
  const { save, saving, failed } = useSavePlan(volume.id, failedPlan, onFailedAfterLeaving)
  const action = saving ? saving.action : volume.plannedAction
  const choices: Choice[] = [NO_PLAN, ...plannedActionsFor(volume.volumeType)]

  return (
    <div className={styles.plan}>
      <div className={styles.control}>
        <Select
          label="Planned action"
          describedBy={failed ? 'plan-error plan-hint' : 'plan-hint'}
          value={action ?? NO_PLAN}
          options={choices.map((choice) => ({
            value: choice,
            label: choice,
            isDestructive: choice === 'Delete volume',
          }))}
          onChange={(choice) => save({ action: choice === NO_PLAN ? null : choice })}
        />
        <span role="status">{saving && 'Saving…'}</span>
      </div>
      {failed && (
        <p id="plan-error" className={styles.error} role="alert">
          Couldn't save “{failed.action ?? NO_PLAN}”. {failed.error.message}
        </p>
      )}
      <p id="plan-hint" className={styles.hint}>
        {action === 'Delete volume'
          ? "This is only a plan. The volume hasn't been deleted."
          : 'A plan only records your intent. Nothing changes in AWS.'}
      </p>
    </div>
  )
}
