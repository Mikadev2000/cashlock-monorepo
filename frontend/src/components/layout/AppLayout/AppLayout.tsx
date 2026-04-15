import { useState } from 'react'
import { Outlet } from 'react-router'
import { Header } from '../Header/Header'
import { Sidebar } from '../Sidebar/Sidebar'
import { Breadcrumb } from '@/components/ui/Breadcrumb/Breadcrumb'
import './AppLayout.scss'

export function AppLayout() {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)

  return (
    <div className="app-layout">
      <Sidebar
        isMobileOpen={isMobileSidebarOpen}
        onMobileClose={() => setIsMobileSidebarOpen(false)}
      />
      {isMobileSidebarOpen && (
        <div
          className="app-layout__backdrop"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}
      <div className="app-layout__right">
        <Header onMobileMenuToggle={() => setIsMobileSidebarOpen((v) => !v)} />
        <main className="app-layout__main">
          <Breadcrumb />
          <Outlet />
        </main>
      </div>
    </div>
  )
}
