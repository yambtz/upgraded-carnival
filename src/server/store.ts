import type {
  FleetUtilizationResponse,
  SummaryResponse,
  VolumeDetails,
  VolumeRow,
} from '../shared/api.ts'
import {
  plannedActionsFor,
  type Eligibility,
  type PlannedAction,
  type Range,
} from '../shared/constants.ts'
import type { UtilizationSample, Volume } from '../shared/volume.ts'
import { fleetUtilization, latestSampleTime, samplesInRange } from './utilization.ts'

type ReviewFailure = 'not_found' | 'already_reviewed'
type PlanFailure = 'not_found' | 'not_reviewed' | 'not_applicable'

function toRow(volume: Volume): VolumeRow {
  return {
    id: volume.id,
    name: volume.name,
    instanceId: volume.instanceId,
    currentSizeGiB: volume.currentSizeGiB,
    utilizationPct: volume.utilizationPct,
    eligibility: volume.eligibility,
    autoscaleStatus: volume.autoscaleStatus,
    reviewed: volume.reviewed,
    plannedAction: volume.plannedAction,
  }
}

function toDetails(volume: Volume): VolumeDetails {
  const { utilizationHistory: _, ...details } = volume
  return details
}

export function createStore(initialVolumes: Volume[]) {
  const volumes = structuredClone(initialVolumes)
  const byId = new Map(volumes.map((volume) => [volume.id, volume]))

  return {
    /**
     * Reviews a volume once. The check and the write are one synchronous step,
     * so only one of two simultaneous requests can succeed.
     */
    review(id: string, review: { note: string; by: string; at: Date }): VolumeDetails | ReviewFailure {
      const volume = byId.get(id)
      if (!volume) return 'not_found'
      if (volume.reviewed) return 'already_reviewed'
      volume.reviewed = true
      volume.reviewNote = review.note
      volume.reviewedBy = review.by
      volume.reviewedAt = review.at.toISOString()
      return toDetails(volume)
    },

    /** Records what the analyst intends to do, or null for no plan. Changes nothing else. */
    plan(id: string, action: PlannedAction | null): VolumeDetails | PlanFailure {
      const volume = byId.get(id)
      if (!volume) return 'not_found'
      if (!volume.reviewed) return 'not_reviewed'
      if (action && !plannedActionsFor(volume.volumeType).includes(action)) return 'not_applicable'
      volume.plannedAction = action
      return toDetails(volume)
    },

    summary(): SummaryResponse {
      const byEligibility: Record<Eligibility, number> = {
        Supported: 0,
        'Pending Setup': 0,
        Unsupported: 0,
      }
      let needsReview = 0
      for (const volume of volumes) {
        byEligibility[volume.eligibility] += 1
        if (!volume.reviewed) needsReview += 1
      }
      return { total: volumes.length, needsReview, byEligibility }
    },

    list(eligibility?: Eligibility): VolumeRow[] {
      return volumes
        .filter((volume) => eligibility === undefined || volume.eligibility === eligibility)
        .map(toRow)
    },

    details(id: string): VolumeDetails | undefined {
      const volume = byId.get(id)
      return volume && toDetails(volume)
    },

    volumeUtilization(id: string, range: Range): UtilizationSample[] | undefined {
      const volume = byId.get(id)
      return volume && samplesInRange(volume.utilizationHistory, range, latestSampleTime(volumes))
    },

    fleetUtilization(range: Range): FleetUtilizationResponse {
      return { range, ...fleetUtilization(volumes, range), totalVolumes: volumes.length }
    },
  }
}
