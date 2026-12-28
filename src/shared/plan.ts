import { z } from 'zod'
import { PLANNED_ACTIONS } from './constants.ts'

// Client code should only `import type` from this file, to keep Zod out of the bundle.

const ACTION_INVALID = `The planned action must be one of: ${PLANNED_ACTIONS.join(', ')}, or null for no plan.`

export const planRequestSchema = z.object(
  { action: z.enum(PLANNED_ACTIONS, ACTION_INVALID).nullable() },
  'The request must be a JSON object with an action.',
)

export type PlanRequest = z.infer<typeof planRequestSchema>
