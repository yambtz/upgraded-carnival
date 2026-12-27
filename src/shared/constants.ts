export const ELIGIBILITIES = ['Supported', 'Pending Setup', 'Unsupported'] as const
export type Eligibility = (typeof ELIGIBILITIES)[number]

export const RANGES = ['3h', '24h'] as const
export type Range = (typeof RANGES)[number]
export const DEFAULT_RANGE: Range = '3h'

export const NOTE_MAX_LENGTH = 500
