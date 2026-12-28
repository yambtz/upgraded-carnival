import { describe, expect, it } from 'vitest'
import { createApp } from '../src/server/app.ts'
import { loadVolumes } from '../src/server/loadVolumes.ts'
import type {
  ApiErrorResponse,
  FleetUtilizationResponse,
  VolumeListResponse,
  VolumeUtilizationResponse,
} from '../src/shared/api.ts'
import type { Volume } from '../src/shared/volume.ts'

const fixture = loadVolumes(new URL('../volumes.json', import.meta.url))
const WITH_SAMPLES = 'vol-0a1b2c3d4e5f60718'
const WITHOUT_SAMPLES = 'vol-0c47e8b15a2d9f630'

async function get<T>(path: string, volumes: Volume[] = fixture) {
  const response = await createApp({ volumes }).request(path)
  return { status: response.status, body: (await response.json()) as T }
}

describe('summary', () => {
  it('counts the whole account', async () => {
    const { body } = await get('/api/summary')
    expect(body).toEqual({
      total: 12,
      needsReview: 10,
      byEligibility: { Supported: 4, 'Pending Setup': 3, Unsupported: 5 },
    })
  })
})

describe('volume list', () => {
  it('returns every volume in fixture order', async () => {
    const { body } = await get<VolumeListResponse>('/api/volumes')
    expect(body.total).toBe(12)
    expect(body.volumes.map((v) => v.id)).toEqual(fixture.map((v) => v.id))
  })

  it('returns only the table fields, with their real values', async () => {
    const { body } = await get<VolumeListResponse>('/api/volumes')
    expect(body.volumes.find((v) => v.id === 'vol-02d8f5b3a1e7c6940')).toEqual({
      id: 'vol-02d8f5b3a1e7c6940',
      name: null,
      instanceId: 'i-06db6c20e2d97c3d2',
      currentSizeGiB: 2,
      utilizationPct: 55,
      eligibility: 'Unsupported',
      autoscaleStatus: 'Unsupported Volume Size',
      reviewed: true,
      plannedAction: null,
    })
    expect(body.volumes[0]).toMatchObject({ name: 'orders-db-data', reviewed: false })
  })

  it.each([
    {
      eligibility: 'Supported',
      ids: [
        'vol-0a1b2c3d4e5f60718',
        'vol-03f9d2a6c81b47e05',
        'vol-0c47e8b15a2d9f630',
        'vol-07d5a3e90b6c1f482',
      ],
    },
    {
      eligibility: 'Pending Setup',
      ids: ['vol-0e2b8c47f1a63d950', 'vol-05a9c1d7e3b48f260', 'vol-09c3f6a2d8e105b74'],
    },
    {
      eligibility: 'Unsupported',
      ids: [
        'vol-0b6e4d1a7c9f32850',
        'vol-02d8f5b3a1e7c6940',
        'vol-0f1c7a9e5d3b28640',
        'vol-08e4b2d6f0a9c1735',
        'vol-04b7d9c3e1f5a8260',
      ],
    },
  ])('filters by $eligibility in fixture order', async ({ eligibility, ids }) => {
    const { body } = await get<VolumeListResponse>(
      `/api/volumes?eligibility=${encodeURIComponent(eligibility)}`,
    )
    expect(body.volumes.map((v) => v.id)).toEqual(ids)
    expect(body.total).toBe(ids.length)
  })
})

describe('volume details', () => {
  it('returns every field except history, keeping missing values as null', async () => {
    const { utilizationHistory: _, ...expected } = fixture.find((v) => v.id === WITHOUT_SAMPLES)!
    const { body } = await get(`/api/volumes/${WITHOUT_SAMPLES}`)
    expect(body).toEqual(expected)
    expect(body).toMatchObject({ name: null, utilizationPct: null, lastAttached: null })
  })
})

describe('volume utilization', () => {
  it.each([
    { query: '', count: 6, first: '2026-02-11T09:30:00Z' },
    { query: '?range=3h', count: 6, first: '2026-02-11T09:30:00Z' },
    { query: '?range=24h', count: 48, first: '2026-02-10T12:30:00Z' },
  ])('returns only samples in range for "$query"', async ({ query, count, first }) => {
    const { body } = await get<VolumeUtilizationResponse>(
      `/api/volumes/${WITH_SAMPLES}/utilization${query}`,
    )
    expect(body.samples).toHaveLength(count)
    expect(body.samples[0].at).toBe(first)
    expect(body.samples.at(-1)!.at).toBe('2026-02-11T12:00:00Z')
  })

  it('returns no samples for a volume without history', async () => {
    const { status, body } = await get<VolumeUtilizationResponse>(
      `/api/volumes/${WITHOUT_SAMPLES}/utilization`,
    )
    expect(status).toBe(200)
    expect(body.samples).toEqual([])
  })

  it('ends the range at the newest sample of any volume, not of this one', async () => {
    const stopped = { at: '2026-01-01T01:00:00Z', utilizationPct: 20, usedGiB: 10 }
    const recent = { at: '2026-01-01T10:00:00Z', utilizationPct: 40, usedGiB: 30 }
    const volumes = [
      { ...fixture[0], utilizationHistory: [stopped] },
      { ...fixture[1], utilizationHistory: [recent] },
    ]
    const path = `/api/volumes/${fixture[0].id}/utilization`
    const last3h = await get<VolumeUtilizationResponse>(path, volumes)
    const last24h = await get<VolumeUtilizationResponse>(`${path}?range=24h`, volumes)
    expect(last3h.body.samples).toEqual([])
    expect(last24h.body.samples).toEqual([stopped])
  })
})

describe('fleet utilization', () => {
  it('averages percent and sums usage over the volumes with samples', async () => {
    const { body } = await get<FleetUtilizationResponse>('/api/fleet/utilization')
    expect(body).toMatchObject({ range: '3h', volumesCovered: 9, totalVolumes: 12 })
    expect(body.points).toHaveLength(6)
    expect(body.points[0].at).toBe('2026-02-11T09:30:00Z')
    const latest = body.points.at(-1)!
    expect(latest.at).toBe('2026-02-11T12:00:00Z')
    expect(latest.utilizationPct).toBeCloseTo(36.11, 2)
    expect(latest.usedGiB).toBeCloseTo(2510.8, 5)
  })

  it('covers 24 hours when asked', async () => {
    const { body } = await get<FleetUtilizationResponse>('/api/fleet/utilization?range=24h')
    expect(body.points).toHaveLength(48)
    expect(body.points[0].at).toBe('2026-02-10T12:30:00Z')
  })

  it('aggregates each timestamp over only the volumes sampled then', async () => {
    const early = { at: '2026-01-01T10:00:00Z', utilizationPct: 20, usedGiB: 10 }
    const late = { at: '2026-01-01T10:30:00Z', utilizationPct: 40, usedGiB: 30 }
    const tooOld = { at: '2026-01-01T01:00:00Z', utilizationPct: 99, usedGiB: 99 }
    const histories = [
      [late],
      [early, { ...late, utilizationPct: 60, usedGiB: 50 }],
      [tooOld],
      [],
    ]
    const volumes = histories.map((utilizationHistory, i) => ({
      ...fixture[i],
      utilizationHistory,
    }))
    const { body } = await get<FleetUtilizationResponse>('/api/fleet/utilization', volumes)
    expect(body).toEqual({
      range: '3h',
      points: [early, { at: late.at, utilizationPct: 50, usedGiB: 80 }],
      volumesCovered: 2,
      totalVolumes: 4,
    })
  })

  it.each([
    { when: 'no volume has samples', volumes: [{ ...fixture[0], utilizationHistory: [] }] },
    { when: 'there are no volumes', volumes: [] },
  ])('is empty when $when', async ({ volumes }) => {
    const { body } = await get<FleetUtilizationResponse>('/api/fleet/utilization', volumes)
    expect(body).toEqual({
      range: '3h',
      points: [],
      volumesCovered: 0,
      totalVolumes: volumes.length,
    })
  })
})

describe('rejected requests', () => {
  it.each([
    { path: '/api/volumes?eligibility=supported', status: 400, code: 'invalid_request' },
    { path: '/api/volumes?eligibility=', status: 400, code: 'invalid_request' },
    { path: '/api/fleet/utilization?range=7d', status: 400, code: 'invalid_request' },
    {
      path: `/api/volumes/${WITH_SAMPLES}/utilization?range=7d`,
      status: 400,
      code: 'invalid_request',
    },
    { path: '/api/volumes/vol-unknown', status: 404, code: 'not_found' },
    { path: '/api/volumes/vol-unknown/utilization', status: 404, code: 'not_found' },
    { path: '/api/nope', status: 404, code: 'not_found' },
  ])('$path returns $status', async ({ path, status, code }) => {
    const response = await get<ApiErrorResponse>(path)
    expect(response.status).toBe(status)
    expect(response.body.error.code).toBe(code)
    expect(response.body.error.message).not.toBe('')
  })
})
