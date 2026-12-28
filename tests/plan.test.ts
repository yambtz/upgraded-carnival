import { describe, expect, it } from 'vitest'
import { createApp } from '../src/server/app.ts'
import { loadVolumes } from '../src/server/loadVolumes.ts'
import type { SummaryResponse, VolumeDetails } from '../src/shared/api.ts'

const fixture = loadVolumes(new URL('../volumes.json', import.meta.url))
const UNREVIEWED = 'vol-0a1b2c3d4e5f60718'
const REVIEWED_IO2 = 'vol-05a9c1d7e3b48f260'
const REVIEWED_GP3 = 'vol-02d8f5b3a1e7c6940'

function setup() {
  const app = createApp({ volumes: fixture })
  const get = async <T>(path: string) => (await (await app.request(path)).json()) as T
  const put = async (id: string, body: unknown) => {
    const response = await app.request(`/api/volumes/${id}/plan`, {
      method: 'PUT',
      body: typeof body === 'string' ? body : JSON.stringify(body),
    })
    return { status: response.status, body: (await response.json()) as unknown }
  }
  const everything = async () => ({
    summary: await get<SummaryResponse>('/api/summary'),
    volumes: await Promise.all(fixture.map((v) => get<VolumeDetails>(`/api/volumes/${v.id}`))),
  })
  return { put, everything }
}

describe('planning an action', () => {
  it('saves, changes and clears the plan, and nothing else', async () => {
    const { put, everything } = setup()
    const before = await everything()
    const original = before.volumes.find((v) => v.id === REVIEWED_IO2)!
    expect(original.plannedAction).toBeNull()

    for (const action of ['Migrate to gp3', 'Delete volume', null] as const) {
      const planned = { ...original, plannedAction: action }
      expect(await put(REVIEWED_IO2, { action, eligibility: 'Supported' })).toEqual({
        status: 200,
        body: planned,
      })
      expect(await everything()).toEqual({
        summary: before.summary,
        volumes: before.volumes.map((v) => (v.id === REVIEWED_IO2 ? planned : v)),
      })
    }
  })

  it.each([
    { why: 'an unreviewed volume', id: UNREVIEWED, body: { action: 'Keep as is' }, status: 409, code: 'not_reviewed' },
    { why: 'gp3 for a gp3 volume', id: REVIEWED_GP3, body: { action: 'Migrate to gp3' }, status: 400, code: 'invalid_request' },
    { why: 'an unknown action', id: REVIEWED_IO2, body: { action: 'Shrink' }, status: 400, code: 'invalid_request' },
    { why: 'a missing action', id: REVIEWED_IO2, body: {}, status: 400, code: 'invalid_request' },
    { why: 'broken JSON', id: REVIEWED_IO2, body: '{"action":', status: 400, code: 'invalid_request' },
    { why: 'an unknown volume', id: 'vol-unknown', body: { action: 'Keep as is' }, status: 404, code: 'not_found' },
  ])('rejects $why and saves nothing', async ({ id, body, status, code }) => {
    const { put, everything } = setup()
    const before = await everything()
    const response = await put(id, body)
    expect(response.status).toBe(status)
    expect(response.body).toMatchObject({ error: { code } })
    expect(await everything()).toEqual(before)
  })
})
