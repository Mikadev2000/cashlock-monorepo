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
