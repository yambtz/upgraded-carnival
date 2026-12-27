import type { Range } from '../shared/constants.ts'
import type { UtilizationSample, Volume } from '../shared/volume.ts'

const RANGE_MS: Record<Range, number> = {
  '3h': 3 * 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
}

/**
 * Ranges end at the newest sample in the dataset rather than the wall clock,
 * because the fixture's samples are from a fixed day. Null when there are none.
 */
export function latestSampleTime(volumes: Volume[]): number | null {
  let latest: number | null = null
  for (const volume of volumes) {
    for (const sample of volume.utilizationHistory) {
      const at = Date.parse(sample.at)
      if (latest === null || at > latest) latest = at
    }
  }
  return latest
}

/** Excludes the start of the range, so 3 hours of half-hourly samples is 6. */
export function samplesInRange(
  samples: UtilizationSample[],
  range: Range,
  end: number | null,
): UtilizationSample[] {
  if (end === null) return []
  const start = end - RANGE_MS[range]
  return samples.filter((sample) => {
    const at = Date.parse(sample.at)
    return at > start && at <= end
  })
}

/**
 * Per timestamp: mean utilization and total usage across the volumes that have
 * a sample then. Volumes without one are left out, not counted as 0.
 */
export function fleetUtilization(
  volumes: Volume[],
  range: Range,
): { points: UtilizationSample[]; volumesCovered: number } {
  const end = latestSampleTime(volumes)
  const totals = new Map<string, { count: number; pct: number; gib: number }>()
  let volumesCovered = 0

  for (const volume of volumes) {
    const samples = samplesInRange(volume.utilizationHistory, range, end)
    if (samples.length > 0) volumesCovered += 1
    for (const sample of samples) {
      const total = totals.get(sample.at) ?? { count: 0, pct: 0, gib: 0 }
      total.count += 1
      total.pct += sample.utilizationPct
      total.gib += sample.usedGiB
      totals.set(sample.at, total)
    }
  }

  const points = [...totals]
    .map(([at, { count, pct, gib }]) => ({ at, utilizationPct: pct / count, usedGiB: gib }))
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
  return { points, volumesCovered }
}
