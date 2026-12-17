import { Loader2 } from 'lucide-react'
import { useServerStatus } from '@/context/ServerStatusContext'
import './ServerStatusBanner.scss'

/** Shown above the page while the backend wakes up; disappears once it answers. */
export function ServerStatusBanner() {
  const { serverStatus } = useServerStatus()

  // The live region stays mounted so screen readers announce the banner when it appears
  return (
    <div role="status">
      {serverStatus === 'starting' && (
        <div className="server-status-banner">
          <div className="server-status-banner__box">
            <Loader2 size={16} className="server-status-banner__spinner" aria-hidden="true" />
            Server is starting up — saves will complete automatically
          </div>
        </div>
      )}
    </div>
  )
}
