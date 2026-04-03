import { Outlet } from 'react-router'
import { Header } from '../Header/Header'
import { Sidebar } from '../Sidebar/Sidebar'
import { Breadcrumb } from '@/components/ui/Breadcrumb/Breadcrumb'
import './AppLayout.scss'

export function AppLayout() {
  return (
    <div className="app-layout">
      <Sidebar />
      <div className="app-layout__right">
        <Header />
        <main className="app-layout__main">
          <Breadcrumb />
          <Outlet />
        </main>
      </div>
    </div>
  )
}
