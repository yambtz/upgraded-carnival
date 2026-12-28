import { z } from 'zod'
import { ELIGIBILITIES, PLANNED_ACTIONS } from './constants.ts'

// Client code should only `import type` from this file, to keep Zod out of the bundle.

const timestamp = z.iso.datetime()

/** One reading for a volume, or one aggregated point for the fleet. */
const utilizationSampleSchema = z.object({
  at: timestamp,
  utilizationPct: z.number(),
  usedGiB: z.number(),
})

export const volumeSchema = z.object({
  id: z.string().min(1),
  name: z.string().nullable(),
  region: z.string(),
  eligibility: z.enum(ELIGIBILITIES),
  autoscaleStatus: z.string(),
  instanceId: z.string().nullable(),
  cluster: z.string().nullable(),
  nodeGroup: z.string().nullable(),
  volumeType: z.string(),
  currentSizeGiB: z.number(),
  originalSizeGiB: z.number(),
  usedGiB: z.number().nullable(),
  utilizationPct: z.number().nullable(),
  iops: z.number().nullable(),
  throughputMiBps: z.number().nullable(),
  lastAttached: timestamp.nullable(),
  state: z.string(),
  tags: z.array(z.object({ key: z.string(), value: z.string() })),
  eligibilityNotes: z.array(z.object({ title: z.string(), detail: z.string() })),
  reviewed: z.boolean(),
  reviewNote: z.string().nullable(),
  reviewedBy: z.string().nullable(),
  reviewedAt: timestamp.nullable(),
  /** Null when no plan is recorded, as in the supplied fixture, which doesn't have this field. */
  plannedAction: z.enum(PLANNED_ACTIONS).nullable().default(null),
  utilizationHistory: z.array(utilizationSampleSchema),
})

export type UtilizationSample = z.infer<typeof utilizationSampleSchema>
export type Volume = z.infer<typeof volumeSchema>
