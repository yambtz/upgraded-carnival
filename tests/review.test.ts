import { describe, expect, it } from 'vitest'
import { createApp } from '../src/server/app.ts'
import { loadVolumes } from '../src/server/loadVolumes.ts'
import type {
  ApiErrorResponse,
  ReviewResponse,
  SummaryResponse,
  VolumeDetails,
  VolumeListResponse,
} from '../src/shared/api.ts'

const fixture = loadVolumes(new URL('../volumes.json', import.meta.url))
const UNREVIEWED = 'vol-0a1b2c3d4e5f60718'
const REVIEWED = 'vol-05a9c1d7e3b48f260'
const NOW = '2026-12-27T20:15:30.000Z'

function setup() {
  const app = createApp({ volumes: fixture, now: () => new Date(NOW) })
  const get = async <T>(path: string) => (await (await app.request(path)).json()) as T
  const post = async (id: string, body: string) => {
    const response = await app.request(`/api/volumes/${id}/review`, { method: 'POST', body })
    return { status: response.status, body: (await response.json()) as unknown }
  }
  const everything = async () => ({
    summary: await get<SummaryResponse>('/api/summary'),
    volumes: await Promise.all(fixture.map((v) => get<VolumeDetails>(`/api/volumes/${v.id}`))),
  })
  return { get, post, everything }
}

describe('saving a review', () => {
  it('saves the trimmed note with the server’s reviewer and time, and nothing else', async () => {
    const { get, post, everything } = setup()
    const before = await everything()

    const { status, body } = await post(
      UNREVIEWED,
      JSON.stringify({
        note: '  Looks fine.\n ',
        reviewedBy: 'someone-else',
        reviewedAt: '2001-01-01T00:00:00Z',
        eligibility: 'Unsupported',
      }),
    )

    const original = before.volumes.find((v) => v.id === UNREVIEWED)!
    const reviewed = {
      ...original,
      reviewed: true,
      reviewNote: 'Looks fine.',
      reviewedBy: 'Automation',
      reviewedAt: NOW,
    }
    const summary = { ...before.summary, needsReview: 9 }
    expect(status).toBe(200)
    expect(body).toEqual({ volume: reviewed, summary } satisfies ReviewResponse)

    expect(await everything()).toEqual({
      summary,
      volumes: before.volumes.map((v) => (v.id === UNREVIEWED ? reviewed : v)),
    })
    const list = await get<VolumeListResponse>('/api/volumes?eligibility=Supported')
    expect(list.volumes.map((v) => v.reviewed)).toEqual([true, false, false, false])
  })

  it.each([
    { length: 1, status: 200 },
    { length: 500, status: 200 },
    { length: 501, status: 400 },
  ])('returns $status for a $length-character note, not counting outer spaces', async (row) => {
    for (const character of ['x', '🙂']) {
      const note = `  ${character.repeat(row.length)}  `
      const response = await setup().post(UNREVIEWED, JSON.stringify({ note }))
      expect(response.status, character).toBe(row.status)
    }
  })

  it.each([
    { sent: 'no note', body: '{}', message: 'Enter a review note.' },
    { sent: 'an empty note', body: '{"note":""}', message: 'Enter a review note.' },
    { sent: 'a blank note', body: '{"note":" \\n\\t "}', message: 'Enter a review note.' },
    { sent: 'an invisible note', body: '{"note":"\\u200b\\u2060"}', message: 'Enter a review note.' },
    { sent: 'a number', body: '{"note":42}', message: 'The review note must be text.' },
    { sent: 'null', body: '{"note":null}', message: 'The review note must be text.' },
    { sent: 'an array body', body: '[]', message: 'The request must be a JSON object with a note.' },
    { sent: 'broken JSON', body: '{"note":', message: 'The request must be a JSON object with a note.' },
    { sent: 'no body', body: '', message: 'The request must be a JSON object with a note.' },
  ])('rejects $sent and saves nothing', async ({ body, message }) => {
    const { post, everything } = setup()
    const before = await everything()
    const response = await post(UNREVIEWED, body)
    expect(response.status).toBe(400)
    expect(response.body).toEqual({
      error: { code: 'invalid_request', message },
    } satisfies ApiErrorResponse)
    expect(await everything()).toEqual(before)
  })

  it('rejects an unknown volume', async () => {
    const response = await setup().post('vol-unknown', '{"note":"Hello"}')
    expect(response.status).toBe(404)
    expect(response.body).toMatchObject({ error: { code: 'not_found' } })
  })

  it('rejects a repeat review and keeps the first one', async () => {
    const { post, everything } = setup()
    const before = await everything()
    const response = await post(REVIEWED, '{"note":"Second opinion"}')
    expect(response.status).toBe(409)
    expect(response.body).toMatchObject({ error: { code: 'already_reviewed' } })
    expect(await everything()).toEqual(before)
  })

  it('accepts only one of two simultaneous reviews', async () => {
    const { get, post } = setup()
    const notes = ['First', 'Second']
    const responses = await Promise.all(
      notes.map((note) => post(UNREVIEWED, JSON.stringify({ note }))),
    )
    expect(responses.map((r) => r.status).sort()).toEqual([200, 409])
    const winner = notes[responses.findIndex((r) => r.status === 200)]
    expect((await get<VolumeDetails>(`/api/volumes/${UNREVIEWED}`)).reviewNote).toBe(winner)
  })

  it('keeps reviews separate between apps', async () => {
    await setup().post(UNREVIEWED, '{"note":"Hello"}')
    expect((await setup().get<SummaryResponse>('/api/summary')).needsReview).toBe(10)
  })
})
