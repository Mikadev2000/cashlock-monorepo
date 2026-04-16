import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/context/ToastContext'

export type ServerStatus = 'checking' | 'starting' | 'up'

interface QueuedItem {
  label: string
  fn: () => Promise<unknown>
}

interface ServerStatusContextValue {
  serverStatus: ServerStatus
  enqueue: (label: string, fn: () => Promise<unknown>) => void
}

const ServerStatusContext = createContext<ServerStatusContextValue | null>(null)

const POLL_INTERVAL_MS = 4000
const HEALTH_URL = `${import.meta.env.VITE_API_URL}/actuator/health`

export function ServerStatusProvider({ children }: { children: React.ReactNode }) {
  const [serverStatus, setServerStatus] = useState<ServerStatus>('checking')
  const { showToast, dismissToast } = useToast()
  const queryClient = useQueryClient()

  const queue = useRef<QueuedItem[]>([])
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const startingToastId = useRef<string | null>(null)
  const statusRef = useRef<ServerStatus>('checking')

  function stopPolling() {
    if (pollRef.current !== null) {
      clearInterval(pollRef.current)
      pollRef.current = null
    }
  }

  const drainQueue = useCallback(async () => {
    const items = queue.current.splice(0)
    for (const item of items) {
      try {
        await item.fn()
        showToast({ message: item.label, variant: 'success' })
      } catch {
        // item failed after server woke — re-queue for one more retry
        queue.current.push(item)
      }
    }
  }, [showToast])

  const markUp = useCallback(() => {
    if (statusRef.current === 'up') return
    statusRef.current = 'up'
    setServerStatus('up')
    stopPolling()
    if (startingToastId.current) {
      dismissToast(startingToastId.current)
      startingToastId.current = null
    }
    queryClient.invalidateQueries()
    drainQueue()
  }, [dismissToast, drainQueue, queryClient])

  const checkHealth = useCallback(async () => {
    try {
      const res = await fetch(HEALTH_URL, { method: 'GET' })
      if (res.ok) {
        markUp()
      } else {
        throw new Error(`status ${res.status}`)
      }
    } catch {
      if (statusRef.current !== 'starting') {
        statusRef.current = 'starting'
        setServerStatus('starting')
        startingToastId.current = showToast({
          message: 'Server is starting up — saves will complete automatically',
          variant: 'info',
          persistent: true,
        })
        pollRef.current = setInterval(checkHealth, POLL_INTERVAL_MS)
      }
    }
  }, [markUp, showToast])

  useEffect(() => {
    checkHealth()
    return () => stopPolling()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const enqueue = useCallback((label: string, fn: () => Promise<unknown>) => {
    if (statusRef.current === 'up') {
      fn().then(() => showToast({ message: label, variant: 'success' })).catch(() => {})
    } else {
      queue.current.push({ label, fn })
    }
  }, [showToast])

  return (
    <ServerStatusContext.Provider value={{ serverStatus, enqueue }}>
      {children}
    </ServerStatusContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useServerStatus() {
  const ctx = useContext(ServerStatusContext)
  if (!ctx) throw new Error('useServerStatus must be used within ServerStatusProvider')
  return ctx
}
