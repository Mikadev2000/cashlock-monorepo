
import { useRef } from 'react'
import { useNavigate } from 'react-router'
// import { MetalFx } from 'metal-fx'
import logo from '@/assets/ic_cashlock_logo.png'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'
import { Avatar, AvatarFallback } from '@/components/ui/Avatar/Avatar'
import { Button } from '@/components/ui/Button/Button'
import { Breadcrumb } from '@/components/ui/Breadcrumb/Breadcrumb'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu/DropdownMenu'
import { Moon, Sun, Settings, LogOut, Menu, Sparkles } from 'lucide-react'
import './Header.scss'

interface HeaderProps {
  onMobileMenuToggle?: () => void
}

export function Header({ onMobileMenuToggle }: HeaderProps) {
  const { user, signOut } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const avatarTriggerRef = useRef<HTMLButtonElement>(null)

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
        <Breadcrumb />
      </div>

      <div className="header__actions">
        {/* <MetalFx preset="chromatic" theme={theme} strength={1} reflectionTargets={[avatarTriggerRef]}> */}
          <Button variant="outline">
            <Sparkles size={14} />
            Ask AI
          </Button>
        {/* </MetalFx> */}
        <DropdownMenu>
          <DropdownMenuTrigger render={
            <button ref={avatarTriggerRef} className="header__avatar-trigger">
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
            <DropdownMenuItem onClick={toggleTheme}>
              {theme === 'light' ? <Moon /> : <Sun />}
              {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
            </DropdownMenuItem>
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
