import { useEffect, useState } from 'react'
import { Outlet } from 'react-router'
import { Header } from '../Header/Header'
import { Sidebar } from '../Sidebar/Sidebar'
import { AskAiDrawer } from '../AskAiDrawer/AskAiDrawer'
import { Stack } from '../Stack/Stack'
import { StackItem } from '../Stack/Stack.components'
import { cn } from '@/lib/utils'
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
      <Stack direction="row" gap={0} className="app-layout__body">
        {/* The slot reserves the sidebar's space in the flex row; the sidebar itself
            is absolutely positioned inside it so hover-expand overlays the content. */}
        <StackItem
          className={cn(
            'app-layout__sidebar-slot',
            isLocked && 'app-layout__sidebar-slot--locked',
          )}
        >
          <Sidebar
            isLocked={isLocked}
            isMobileOpen={isMobileSidebarOpen}
            onMobileClose={() => setIsMobileSidebarOpen(false)}
          />
        </StackItem>
        {isMobileSidebarOpen && (
          <button
            type="button"
            className="app-layout__backdrop"
            aria-label="Close sidebar"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
        )}
        <main className="app-layout__main">
          <Outlet />
        </main>
        <AskAiDrawer isOpen={isAiDrawerOpen} onClose={() => setIsAiDrawerOpen(false)} />
      </Stack>
    </div>
  )
}
