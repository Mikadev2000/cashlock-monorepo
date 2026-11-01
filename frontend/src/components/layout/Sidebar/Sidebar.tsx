import { useState } from 'react'
import { NavLink } from 'react-router'
import { useQueryClient, type QueryClient } from '@tanstack/react-query'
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
import { prefetchAnalyticsOverview, prefetchTransactionsPage } from '@/api/prefetch'
import './Sidebar.scss'

interface NavItem {
  to: string
  label: string
  icon: typeof LayoutDashboard
  end?: boolean
  prefetch?: (queryClient: QueryClient) => unknown
}

const navItems: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight, prefetch: prefetchTransactionsPage },
  { to: '/accounts', label: 'Accounts', icon: Wallet },
  { to: '/categories', label: 'Categories & Brands', icon: Tag },
  { to: '/cards', label: 'Cards', icon: CreditCard },
  { to: '/budgets', label: 'Budgets', icon: PiggyBank },
  { to: '/analytics', label: 'Analytics', icon: LineChart, prefetch: prefetchAnalyticsOverview },
  { to: '/forecast', label: 'Forecast', icon: TrendingUp },
]

interface SidebarProps {
  isLocked?: boolean
  isMobileOpen?: boolean
  onMobileClose?: () => void
}

export function Sidebar({ isLocked, isMobileOpen, onMobileClose }: SidebarProps) {
  const [isHovered, setIsHovered] = useState(false)
  const queryClient = useQueryClient()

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
        {navItems.map(({ to, label, icon: Icon, end, prefetch }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn('sidebar__item', isActive && 'sidebar__item--active')
            }
            onClick={() => onMobileClose?.()}
            onMouseEnter={prefetch ? () => prefetch(queryClient) : undefined}
            onFocus={prefetch ? () => prefetch(queryClient) : undefined}
          >
            <Icon />
            <span className="sidebar__label">{label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
