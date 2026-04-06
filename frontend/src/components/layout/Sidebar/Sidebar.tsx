import { useEffect, useState } from 'react'
import { NavLink } from 'react-router'
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  LayoutDashboard,
  PiggyBank,
  Tag,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/Tooltip/Tooltip'
import './Sidebar.scss'

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { to: '/categories', label: 'Categories & Brands', icon: Tag },
  { to: '/budgets', label: 'Budgets', icon: PiggyBank },
  { to: '/cards', label: 'Cards', icon: CreditCard },
]

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem('sidebar-collapsed') === 'true',
  )

  useEffect(() => {
    localStorage.setItem('sidebar-collapsed', String(collapsed))
  }, [collapsed])

  return (
    <aside className={cn('sidebar', collapsed && 'sidebar--collapsed')}>
      <nav className="sidebar__nav">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <Tooltip key={to}>
            <TooltipTrigger
              render={
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      'sidebar__item',
                      collapsed && 'sidebar__item--collapsed',
                      isActive && 'sidebar__item--active',
                    )
                  }
                >
                  <Icon />
                  {!collapsed && <span>{label}</span>}
                </NavLink>
              }
            />
            {collapsed && (
              <TooltipContent side="right">{label}</TooltipContent>
            )}
          </Tooltip>
        ))}
      </nav>

      <div className="sidebar__footer">
        <button
          className="sidebar__toggle"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight /> : <ChevronLeft />}
        </button>
      </div>
    </aside>
  )
}
