import { createContext, useContext, useState, useCallback } from 'react'

export type ToastVariant = 'info' | 'success'

export interface ToastItem {
  id: string
  message: string
  variant: ToastVariant
  persistent?: boolean
}

interface ToastContextValue {
  toasts: ToastItem[]
  showToast: (opts: Omit<ToastItem, 'id'>) => string
  dismissToast: (id: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const AUTO_DISMISS_MS = 4000

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const showToast = useCallback((opts: Omit<ToastItem, 'id'>): string => {
    const id = crypto.randomUUID()
    setToasts((prev) => [...prev, { ...opts, id }])
    if (!opts.persistent) {
      setTimeout(() => dismissToast(id), AUTO_DISMISS_MS)
    }
    return id
  }, [dismissToast])

  return (
    <ToastContext.Provider value={{ toasts, showToast, dismissToast }}>
      {children}
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
