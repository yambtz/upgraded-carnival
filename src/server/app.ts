import { Hono, type Context } from 'hono'
import { z } from 'zod'
import type {
  ApiErrorCode,
  ApiErrorResponse,
  FleetUtilizationResponse,
  SummaryResponse,
  VolumeDetails,
  VolumeListResponse,
  VolumeUtilizationResponse,
} from '../shared/api.ts'
import { DEFAULT_RANGE, ELIGIBILITIES, RANGES } from '../shared/constants.ts'
import type { Volume } from '../shared/volume.ts'
import { createStore } from './store.ts'

const eligibilityParam = z.enum(ELIGIBILITIES).optional()
const rangeParam = z.enum(RANGES).default(DEFAULT_RANGE)

function fail(c: Context, status: 400 | 404 | 500, code: ApiErrorCode, message: string) {
  return c.json<ApiErrorResponse>({ error: { code, message } }, status)
}

const invalidRange = (c: Context) =>
  fail(c, 400, 'invalid_request', `Range must be one of: ${RANGES.join(', ')}.`)

const volumeNotFound = (c: Context) => fail(c, 404, 'not_found', 'This volume does not exist.')

export function createApp({ volumes }: { volumes: Volume[] }) {
  const store = createStore(volumes)
  const app = new Hono()

  app.get('/api/summary', (c) => c.json<SummaryResponse>(store.summary()))

  app.get('/api/volumes', (c) => {
    const eligibility = eligibilityParam.safeParse(c.req.query('eligibility'))
    if (!eligibility.success) {
      const allowed = ELIGIBILITIES.join(', ')
      return fail(c, 400, 'invalid_request', `Eligibility must be one of: ${allowed}.`)
    }
    const rows = store.list(eligibility.data)
    return c.json<VolumeListResponse>({ volumes: rows, total: rows.length })
  })

  app.get('/api/volumes/:id', (c) => {
    const details = store.details(c.req.param('id'))
    return details ? c.json<VolumeDetails>(details) : volumeNotFound(c)
  })

  app.get('/api/volumes/:id/utilization', (c) => {
    const range = rangeParam.safeParse(c.req.query('range'))
    if (!range.success) return invalidRange(c)
    const samples = store.volumeUtilization(c.req.param('id'), range.data)
    return samples
      ? c.json<VolumeUtilizationResponse>({ range: range.data, samples })
      : volumeNotFound(c)
  })

  app.get('/api/fleet/utilization', (c) => {
    const range = rangeParam.safeParse(c.req.query('range'))
    if (!range.success) return invalidRange(c)
    return c.json<FleetUtilizationResponse>(store.fleetUtilization(range.data))
  })

  app.all('/api/*', (c) => fail(c, 404, 'not_found', 'This API route does not exist.'))

  app.onError((error, c) => {
    console.error(error)
    return fail(c, 500, 'internal_error', 'Something went wrong on the server.')
  })

  return app
}
