export const ELIGIBILITIES = ['Supported', 'Pending Setup', 'Unsupported'] as const
export type Eligibility = (typeof ELIGIBILITIES)[number]

export const RANGES = ['3h', '24h'] as const
export type Range = (typeof RANGES)[number]
export const DEFAULT_RANGE: Range = '3h'

export const NOTE_MAX_LENGTH = 500

/** What an analyst can intend to do with a volume. The app never does any of them. */
export const PLANNED_ACTIONS = [
  'Keep as is',
  'Enable AutoScale',
  'Migrate to gp3',
  'Delete volume',
] as const
export type PlannedAction = (typeof PLANNED_ACTIONS)[number]

/** Leaves out moving to gp3 for a volume that's already there. */
export function plannedActionsFor(volumeType: string): PlannedAction[] {
  return PLANNED_ACTIONS.filter((action) => action !== 'Migrate to gp3' || volumeType !== 'gp3')
}
