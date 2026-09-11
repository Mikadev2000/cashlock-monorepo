import { useEffect, useState } from 'react'
import { Outlet } from 'react-router'
import { Header } from '../Header/Header'
import { Sidebar } from '../Sidebar/Sidebar'
import { AskAiDrawer } from '../AskAiDrawer/AskAiDrawer'
import './AppLayout.scss'

const MOBILE_MEDIA_QUERY = '(max-width: 639px)'

export function AppLayout() {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const [isLocked, setIsLocked] = useState(
    () => localStorage.getItem('sidebar-locked') === 'true',
  )
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState(false)

  useEffect(() => {
    localStorage.setItem('sidebar-locked', String(isLocked))
  }, [isLocked])

  const handleSidebarToggle = () => {
    const isMobile = window.matchMedia(MOBILE_MEDIA_QUERY).matches
    if (isMobile) {
      setIsMobileSidebarOpen((v) => !v)
    } else {
      setIsLocked((v) => !v)
    }
  }

  return (
    <div className="app-layout">
      <Header
        onSidebarToggle={handleSidebarToggle}
        onAskAiToggle={() => setIsAiDrawerOpen((v) => !v)}
      />
      <div className="app-layout__body">
        <Sidebar
          isLocked={isLocked}
          isMobileOpen={isMobileSidebarOpen}
          onMobileClose={() => setIsMobileSidebarOpen(false)}
        />
        {isMobileSidebarOpen && (
          <div
            className="app-layout__backdrop"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
        )}
        <main className="app-layout__main">
          <Outlet />
        </main>
        <AskAiDrawer isOpen={isAiDrawerOpen} onClose={() => setIsAiDrawerOpen(false)} />
      </div>
    </div>
  )
}
