import { Outlet } from 'react-router'
import { Header } from '../Header/Header'
import { Sidebar } from '../Sidebar/Sidebar'
import './AppLayout.scss'

export function AppLayout() {
  return (
    <div className="app-layout">
      <Sidebar />
      <div className="app-layout__right">
        <Header />
        <main className="app-layout__main">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
