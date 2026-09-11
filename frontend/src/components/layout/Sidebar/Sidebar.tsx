import { useState } from 'react'
import { NavLink } from 'react-router'
import {
  ArrowLeftRight,
  CreditCard,
  LayoutDashboard,
  LineChart,
  PiggyBank,
  Tag,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import './Sidebar.scss'

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { to: '/accounts', label: 'Accounts', icon: Wallet },
  { to: '/categories', label: 'Categories & Brands', icon: Tag },
  { to: '/cards', label: 'Cards', icon: CreditCard },
  { to: '/budgets', label: 'Budgets', icon: PiggyBank },
  { to: '/analytics', label: 'Analytics', icon: LineChart },
  { to: '/forecast', label: 'Forecast', icon: TrendingUp },
]

interface SidebarProps {
  isLocked?: boolean
  isMobileOpen?: boolean
  onMobileClose?: () => void
}

export function Sidebar({ isLocked, isMobileOpen, onMobileClose }: SidebarProps) {
  const [isHovered, setIsHovered] = useState(false)

  const isOpen = isLocked || isHovered

  return (
    <aside
      className={cn(
        'sidebar',
        isOpen && 'sidebar--open',
        isLocked && 'sidebar--locked',
        isMobileOpen && 'sidebar--mobile-open',
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <nav className="sidebar__nav">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn('sidebar__item', isActive && 'sidebar__item--active')
            }
            onClick={() => onMobileClose?.()}
          >
            <Icon />
            <span className="sidebar__label">{label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
