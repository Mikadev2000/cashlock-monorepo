
import { useNavigate } from 'react-router'
import logo from '@/assets/ic_cashlock_logo.png'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'
import { Avatar, AvatarFallback } from '@/components/ui/Avatar/Avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu/DropdownMenu'
import { Moon, Sun, Settings, LogOut, Menu } from 'lucide-react'
import { cn } from '@/lib/utils'
import './Header.scss'

interface HeaderProps {
  onMobileMenuToggle?: () => void
}

export function Header({ onMobileMenuToggle }: HeaderProps) {
  const { user, signOut } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()

  const initials = user?.email?.slice(0, 2).toUpperCase() ?? '??'

  return (
    <header className="header">
      <div className="header__brand">
        <button
          className="header__menu-btn"
          onClick={onMobileMenuToggle}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <img src={logo} alt="" className="header__logo" />
        <span className="header__title">Cashlock</span>
      </div>

      <div className="header__actions">
        <DropdownMenu>
          <DropdownMenuTrigger render={
            <button className="header__avatar-trigger">
              <Avatar>
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
            </button>
          } />
          <DropdownMenuContent align="end" style={{ minWidth: '12rem' }}>
            <div style={{
              padding: '6px',
              fontSize: 'var(--cl-size-font-12)',
              color: 'var(--cl-colour-text-muted)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}>
              {user?.email}
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate('/settings')}>
              <Settings />
              Settings
            </DropdownMenuItem>
            <div className="header__theme-row">
              <span className="header__theme-label">Theme</span>
              <div className="header__theme-switcher">
                <button
                  className={cn('header__theme-btn', theme === 'light' && 'header__theme-btn--active')}
                  onClick={() => theme === 'dark' && toggleTheme()}
                  aria-label="Light mode"
                >
                  <Sun size={14} />
                </button>
                <button
                  className={cn('header__theme-btn', theme === 'dark' && 'header__theme-btn--active')}
                  onClick={() => theme === 'light' && toggleTheme()}
                  aria-label="Dark mode"
                >
                  <Moon size={14} />
                </button>
              </div>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={() => signOut()}>
              <LogOut />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
