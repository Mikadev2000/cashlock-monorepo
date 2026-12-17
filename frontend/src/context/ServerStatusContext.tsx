import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import client from '@/api/client'
import { useToast } from '@/context/ToastContext'
import { startServerMonitor, type ServerStatus } from '@/lib/serverMonitor'

export type { ServerStatus }

interface QueuedItem {
  label: string
  fn: () => Promise<unknown>
}

interface ServerStatusContextValue {
  serverStatus: ServerStatus
  enqueue: (label: string, fn: () => Promise<unknown>) => void
}

const ServerStatusContext = createContext<ServerStatusContextValue | null>(null)

export function ServerStatusProvider({ children }: { children: React.ReactNode }) {
  const [serverStatus, setServerStatus] = useState<ServerStatus>('checking')
  const { showToast } = useToast()
  const queryClient = useQueryClient()

  const queue = useRef<QueuedItem[]>([])
  const statusRef = useRef<ServerStatus>('checking')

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

  useEffect(() => startServerMonitor(client, (status, previous) => {
    statusRef.current = status
    setServerStatus(status)
    if (status !== 'up') return
    // After a cold start, reload everything. On a normal load, the data that has
    // already arrived is fresh, so only retry what failed.
    void queryClient.invalidateQueries(
      previous === 'starting' ? {} : { predicate: (query) => query.state.status === 'error' },
    )
    void drainQueue()
  }), [drainQueue, queryClient])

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
