import ReactDOM from 'react-dom'
import { CheckCircle, Loader2, X } from 'lucide-react'
import { useToast } from '@/context/ToastContext'
import './Toast.scss'

export function Toaster() {
  const { toasts, dismissToast } = useToast()

  return ReactDOM.createPortal(
    <div className="toaster" aria-live="polite" aria-label="Notifications">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast--${toast.variant} animate-in slide-in-from-bottom fade-in`}>
          <span className="toast__icon">
            {toast.variant === 'success' && <CheckCircle size={16} />}
            {toast.variant === 'info' && <Loader2 size={16} className="toast__spinner" />}
          </span>
          <span className="toast__message">{toast.message}</span>
          <button
            className="toast__dismiss"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>,
    document.body,
  )
}
