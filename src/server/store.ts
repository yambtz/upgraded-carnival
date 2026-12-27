import type {
  FleetUtilizationResponse,
  SummaryResponse,
  VolumeDetails,
  VolumeRow,
} from '../shared/api.ts'
import type { Eligibility, Range } from '../shared/constants.ts'
import type { UtilizationSample, Volume } from '../shared/volume.ts'
import { fleetUtilization, latestSampleTime, samplesInRange } from './utilization.ts'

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
