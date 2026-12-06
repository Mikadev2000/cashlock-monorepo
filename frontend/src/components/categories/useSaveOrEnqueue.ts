import { useQueryClient, type QueryKey } from '@tanstack/react-query'
import { useServerStatus } from '@/context/ServerStatusContext'

type Mutate<T> = (
  variables: T,
  options: { onSuccess: () => void; onError?: (error: unknown) => void },
) => void

/**
 * Runs a mutation now, or queues it while the server is down.
 * `onQueued` fires immediately after queueing; `onSaved` fires when a live save succeeds.
 */
export function useSaveOrEnqueue() {
  const { serverStatus, enqueue } = useServerStatus()

  return function saveOrEnqueue<T>(
    label: string,
    mutate: Mutate<T>,
    variables: T,
    { onQueued, onSaved }: { onQueued: () => void; onSaved: () => void },
  ) {
    if (serverStatus !== 'up') {
      enqueue(label, () => new Promise<void>((resolve, reject) =>
        mutate(variables, { onSuccess: () => resolve(), onError: reject }),
      ))
      onQueued()
      return
    }
    mutate(variables, { onSuccess: onSaved })
  }
}

interface CreateOrReuseOptions<T> {
  label: string
  /** The trimmed name being created. */
  name: string
  /** Name of an existing entry that matches, if any: it is reused instead of creating a duplicate. */
  existingName?: string
  mutate: Mutate<T>
  payload: T
  /** List query to refresh after a live save. */
  queryKey: QueryKey
  /** Receives the name that ended up selected (existing or new). */
  onDone: (name: string) => void
}

/**
 * The "add" flow shared by the entity modals: reuse an existing entry with the same name,
 * otherwise save (or queue) the new one. A live save refreshes `queryKey` before `onDone`,
 * so the new entry is in the list when the caller selects it; a queued save calls `onDone` at once.
 */
export function useCreateOrReuse() {
  const queryClient = useQueryClient()
  const saveOrEnqueue = useSaveOrEnqueue()

  return function createOrReuse<T>({
    label, name, existingName, mutate, payload, queryKey, onDone,
  }: CreateOrReuseOptions<T>) {
    if (existingName !== undefined) {
      onDone(existingName)
      return
    }
    saveOrEnqueue(label, mutate, payload, {
      onQueued: () => onDone(name),
      onSaved: async () => {
        await queryClient.invalidateQueries({ queryKey })
        onDone(name)
      },
    })
  }
}
