import { queryOptions } from '@tanstack/react-query'
import type { ApiErrorResponse, SummaryResponse, VolumeListResponse } from '../shared/api.ts'
import type { Eligibility } from '../shared/constants.ts'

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

export const volumesQuery = (eligibility: Eligibility | null) =>
  queryOptions({
    queryKey: ['volumes', { eligibility }],
    queryFn: ({ signal }) => {
      const query = eligibility ? `?${new URLSearchParams({ eligibility })}` : ''
      return getJson<VolumeListResponse>(`/api/volumes${query}`, signal)
    },
  })
