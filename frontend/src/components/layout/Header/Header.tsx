
import { useRef } from 'react'
import { useNavigate } from 'react-router'
import logo from '@/assets/logo.svg'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'
import { Avatar, AvatarFallback } from '@/components/ui/Avatar/Avatar'
import { Button } from '@/components/ui/Button/Button'
import { Breadcrumb } from '@/components/ui/Breadcrumb/Breadcrumb'
import { BorderGlow } from '@/components/ui/BorderGlow/BorderGlow'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu/DropdownMenu'
import { Moon, Sun, Settings, LogOut, PanelLeft, Sparkles } from 'lucide-react'
import './Header.scss'

interface HeaderProps {
  onSidebarToggle: () => void
  onAskAiToggle: () => void
}

export function Header({ onSidebarToggle, onAskAiToggle }: HeaderProps) {
  const { user, signOut } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const avatarTriggerRef = useRef<HTMLButtonElement>(null)

  const initials = user?.email?.slice(0, 2).toUpperCase() ?? '??'

  return (
    <header className="header">
      <div className="header__brand">
        <button
          className="header__toggle-btn"
          onClick={onSidebarToggle}
          aria-label="Toggle navigation menu"
        >
          <PanelLeft size={16} />
        </button>
        <img src={logo} alt="" className="header__logo" />
        <span className="header__title">Cashlock</span>
        <Breadcrumb />
      </div>

      <div className="header__actions">
        <BorderGlow speed={8} ring={1} glow={false}>
          <Button variant="outline" className="header__ask-ai-btn" onClick={onAskAiToggle}>
            <Sparkles size={14} fill="currentColor" />
            Ask AI
          </Button>
        </BorderGlow>
        <DropdownMenu>
          <DropdownMenuTrigger render={
            <button ref={avatarTriggerRef} className="header__avatar-trigger">
              <Avatar className="header__avatar">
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
