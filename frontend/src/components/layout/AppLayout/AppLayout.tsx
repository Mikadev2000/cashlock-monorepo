import { useEffect, useState } from 'react'
import { Outlet } from 'react-router'
import { Header } from '../Header/Header'
import { Sidebar } from '../Sidebar/Sidebar'
import { AskAiDrawer } from '../AskAiDrawer/AskAiDrawer'
import { Stack } from '../Stack/Stack'
import { StackItem } from '../Stack/Stack.components'
import { ServerStatusBanner } from './components/ServerStatusBanner/ServerStatusBanner'
import { cn } from '@/lib/utils'
import { withViewTransition } from '@/lib/viewTransition'
import './AppLayout.scss'

const MOBILE_MEDIA_QUERY = '(max-width: 639px)'
// At `sm` and up the Ask AI drawer pushes the main area aside (below it, it overlays)
const DRAWER_PUSH_MEDIA_QUERY = '(min-width: 960px)'

export function AppLayout() {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const [isLocked, setIsLocked] = useState(
    () => localStorage.getItem('sidebar-locked') === 'true',
  )
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState(true)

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

  // The push is animated with a View Transition: the slot's width changes in one step
  // (charts and grids resize once) while the browser animates snapshots of <main>.
  const setAiDrawerOpen = (next: boolean) => {
    withViewTransition(() => setIsAiDrawerOpen(next), {
      when: window.matchMedia(DRAWER_PUSH_MEDIA_QUERY).matches,
    })
  }

  return (
    <div className="app-layout">
      <Header
        onSidebarToggle={handleSidebarToggle}
        onAskAiToggle={() => setAiDrawerOpen(!isAiDrawerOpen)}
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
          <ServerStatusBanner />
          <Outlet />
        </main>
        {/* Like the sidebar slot: reserves the drawer's width in the row so the main
            area is pushed aside rather than overlaid (overlay below `sm`). */}
        <StackItem
          className={cn(
            'app-layout__drawer-slot',
            isAiDrawerOpen && 'app-layout__drawer-slot--open',
          )}
        >
          <AskAiDrawer isOpen={isAiDrawerOpen} onClose={() => setAiDrawerOpen(false)} />
        </StackItem>
      </Stack>
    </div>
  )
}
