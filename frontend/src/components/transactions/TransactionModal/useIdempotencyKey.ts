import { useCallback, useRef } from 'react'

/**
 * Keeps one UUID per distinct payload, so pressing Save again after a lost response
 * is recognised by the backend as the same transaction. An edited payload gets a new key.
 */
export function useIdempotencyKey() {
  const last = useRef<{ body: string; key: string } | null>(null)

  const keyFor = useCallback((payload: object) => {
    const body = JSON.stringify(payload)
    if (last.current?.body !== body) last.current = { body, key: crypto.randomUUID() }
    return last.current.key
  }, [])

  const clear = useCallback(() => {
    last.current = null
  }, [])

  return { keyFor, clear }
}
