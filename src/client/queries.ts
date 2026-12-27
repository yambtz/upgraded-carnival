import { queryOptions, useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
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
    // Read from the signal, because browsers disagree on the error a timeout throws.
    if (init.signal?.reason?.name === 'TimeoutError') {
      throw new Error('The server took too long to reply.', { cause: error })
    }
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

/** A save that failed after its form had closed, kept so the note isn't lost. */
export interface FailedSave {
  volumeId: string
  note: string
  error: Error
}

const SAVE_TIMEOUT_MS = 15_000

/**
 * Saves a volume's review. The result reaches the table, drawer and totals even if
 * the drawer has closed or moved to another volume by the time it arrives. A failure
 * that arrives that late goes to `onFailedAfterLeaving`, as the form can't show it.
 */
export function useSaveReview(
  volumeId: string,
  onFailedAfterLeaving: (failedSave: FailedSave) => void,
) {
  const queryClient = useQueryClient()
  const mutationKey = ['review', volumeId]
  const affectedKeys = [['volumes'], ['volume', volumeId], ['summary']]
  const isMounted = useRef(false)

  useEffect(() => {
    isMounted.current = true
    return () => {
      isMounted.current = false
    }
  }, [])

  // A reply requested before the save could otherwise arrive after it and undo it.
  const cancelReads = () =>
    Promise.all(affectedKeys.map((queryKey) => queryClient.cancelQueries({ queryKey })))
  const refetchReads = () => {
    for (const queryKey of affectedKeys) void queryClient.invalidateQueries({ queryKey })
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
        signal: AbortSignal.timeout(SAVE_TIMEOUT_MS),
      }),
    onSuccess: async ({ volume, summary }) => {
      await cancelReads()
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
      refetchReads()
    },
    onError: async (error, { note }) => {
      if (!isMounted.current) onFailedAfterLeaving({ volumeId, note, error })
      // Already reviewed, perhaps by a save whose reply was lost: show what's stored.
      if (error instanceof ApiError && error.status === 409) {
        await cancelReads()
        refetchReads()
      }
    },
  })

  return {
    error: mutation.error,
    clearError: mutation.reset,
    // Counts saves from an earlier visit to this volume too, not only this form's.
    isSaving: useIsMutating({ mutationKey }) > 0,
    save: (request: ReviewRequest) => {
      if (queryClient.isMutating({ mutationKey }) === 0) mutation.mutate(request)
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
