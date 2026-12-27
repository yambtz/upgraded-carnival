import { queryOptions, useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query'
import type {
  ApiErrorResponse,
  FleetUtilizationResponse,
  ReviewResponse,
  SummaryResponse,
  VolumeDetails,
  VolumeListResponse,
  VolumeUtilizationResponse,
} from '../shared/api.ts'
import type { Eligibility, Range } from '../shared/constants.ts'
import type { ReviewRequest } from '../shared/review.ts'

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function requestJson<T>(path: string, init: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, init)
  } catch (error) {
    if (init.signal?.aborted) throw error
    throw new Error("Can't reach the server.", { cause: error })
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ApiErrorResponse | null
    throw new ApiError(
      body?.error?.message ?? `The server returned an error (${response.status}).`,
      response.status,
    )
  }
  return response.json() as Promise<T>
}

const getJson = <T>(path: string, signal: AbortSignal) => requestJson<T>(path, { signal })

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

/**
 * Saves a volume's review. The result reaches the table, drawer and totals even if
 * the drawer has closed or moved to another volume by the time it arrives.
 */
export function useSaveReview(volumeId: string) {
  const queryClient = useQueryClient()
  const mutationKey = ['review', volumeId]

  const refresh = () => {
    for (const queryKey of [['volumes'], ['volume', volumeId], ['summary']]) {
      void queryClient.invalidateQueries({ queryKey })
    }
  }

  const mutation = useMutation({
    mutationKey,
    // Without this, a save made offline would wait and send itself later.
    networkMode: 'always',
    mutationFn: (request: ReviewRequest) =>
      requestJson<ReviewResponse>(`/api/volumes/${encodeURIComponent(volumeId)}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      }),
    onSuccess: ({ volume, summary }) => {
      // Applied directly, because a failed background refresh would go unnoticed.
      queryClient.setQueryData(volumeQuery(volumeId).queryKey, volume)
      queryClient.setQueryData(summaryQuery.queryKey, summary)
      queryClient.setQueriesData<VolumeListResponse>({ queryKey: ['volumes'] }, (list) =>
        list && {
          ...list,
          volumes: list.volumes.map((row) =>
            row.id === volumeId ? { ...row, reviewed: volume.reviewed } : row,
          ),
        },
      )
      refresh()
    },
    onError: (error) => {
      // Already reviewed, perhaps by a save whose reply was lost: show what's stored.
      if (error instanceof ApiError && error.status === 409) refresh()
    },
  })

  return {
    error: mutation.error,
    clearError: mutation.reset,
    // Counts saves from an earlier visit to this volume too, not only this form's.
    isSaving: useIsMutating({ mutationKey }) > 0,
    save: (request: ReviewRequest, onSaved: () => void) => {
      if (queryClient.isMutating({ mutationKey }) > 0) return
      mutation.mutate(request, { onSuccess: onSaved })
    },
  }
}

/** Any Retry button recovers the whole page, not only the section it's in. */
export function useRetryFailed() {
  const queryClient = useQueryClient()
  return () =>
    void queryClient.refetchQueries({
      type: 'active',
      predicate: (query) => query.state.status === 'error',
    })
}
