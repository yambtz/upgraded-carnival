import { queryOptions, useQueryClient } from '@tanstack/react-query'
import type {
  ApiErrorResponse,
  FleetUtilizationResponse,
  SummaryResponse,
  VolumeDetails,
  VolumeListResponse,
  VolumeUtilizationResponse,
} from '../shared/api.ts'
import type { Eligibility, Range } from '../shared/constants.ts'

async function getJson<T>(path: string, signal: AbortSignal): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, { signal })
  } catch (error) {
    if (signal.aborted) throw error
    throw new Error("Can't reach the server.", { cause: error })
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ApiErrorResponse | null
    throw new Error(body?.error?.message ?? `The server returned an error (${response.status}).`)
  }
  return response.json() as Promise<T>
}

export const summaryQuery = queryOptions({
  queryKey: ['summary'],
  queryFn: ({ signal }) => getJson<SummaryResponse>('/api/summary', signal),
})

export const fleetUtilizationQuery = (range: Range) =>
  queryOptions({
    queryKey: ['fleet-utilization', { range }],
    queryFn: ({ signal }) =>
      getJson<FleetUtilizationResponse>(`/api/fleet/utilization?range=${range}`, signal),
  })

export const volumesQuery = (eligibility: Eligibility | null) =>
  queryOptions({
    queryKey: ['volumes', { eligibility }],
    queryFn: ({ signal }) => {
      const query = eligibility ? `?${new URLSearchParams({ eligibility })}` : ''
      return getJson<VolumeListResponse>(`/api/volumes${query}`, signal)
    },
  })

export const volumeQuery = (id: string) =>
  queryOptions({
    queryKey: ['volume', id],
    queryFn: ({ signal }) =>
      getJson<VolumeDetails>(`/api/volumes/${encodeURIComponent(id)}`, signal),
  })

export const volumeUtilizationQuery = (id: string, range: Range) =>
  queryOptions({
    queryKey: ['volume-utilization', id, { range }],
    queryFn: ({ signal }) =>
      getJson<VolumeUtilizationResponse>(
        `/api/volumes/${encodeURIComponent(id)}/utilization?range=${range}`,
        signal,
      ),
  })

/** Any Retry button recovers the whole page, not only the section it's in. */
export function useRetryFailed() {
  const queryClient = useQueryClient()
  return () =>
    void queryClient.refetchQueries({
      type: 'active',
      predicate: (query) => query.state.status === 'error',
    })
}
