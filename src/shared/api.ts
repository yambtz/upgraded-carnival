import type { Eligibility, Range } from './constants.ts'
import type { UtilizationSample, Volume } from './volume.ts'

export type VolumeDetails = Omit<Volume, 'utilizationHistory'>

export type VolumeRow = Pick<
  Volume,
  | 'id'
  | 'name'
  | 'instanceId'
  | 'currentSizeGiB'
  | 'utilizationPct'
  | 'eligibility'
  | 'autoscaleStatus'
  | 'reviewed'
>

export interface SummaryResponse {
  total: number
  needsReview: number
  byEligibility: Record<Eligibility, number>
}

export interface VolumeListResponse {
  volumes: VolumeRow[]
  total: number
}

export interface VolumeUtilizationResponse {
  range: Range
  samples: UtilizationSample[]
}

export interface FleetUtilizationResponse {
  range: Range
  points: UtilizationSample[]
  volumesCovered: number
  totalVolumes: number
}

export type ApiErrorCode = 'invalid_request' | 'not_found' | 'internal_error'

export interface ApiErrorResponse {
  error: { code: ApiErrorCode; message: string }
}
