import { useState } from 'react'
import logo from '@/assets/ic_cashlock_logo.png'
import { useNavigate, useLocation, Navigate, Link } from 'react-router'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/Button/Button'
import { Input } from '@/components/ui/Input/Input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card/Card'
import './LoginPage.scss'

export function LoginPage() {
  const { session, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: Location })?.from?.pathname ?? '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (loading) return null
  if (session) return <Navigate to={from} replace />

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSubmitting(true)

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setError(error.message)
      setSubmitting(false)
    } else {
      navigate(from, { replace: true })
    }
  }

  return (
    <div className="login-page">
      <Card className="login-page__card">
        <CardHeader>
          <div className="login-page__brand">
            <img src={logo} alt="" className="login-page__logo" />
            <span className="login-page__brand-name">Cashlock</span>
          </div>
          <CardTitle>Sign in</CardTitle>
          <CardDescription>Enter your email and password to continue</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void handleSubmit(e)} className="login-page__form">
            <div className="login-page__field">
              <label htmlFor="email" className="login-page__label">Email</label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="login-page__field">
              <label htmlFor="password" className="login-page__label">Password</label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {error && <p className="login-page__error">{error}</p>}
            <Button type="submit" className="login-page__submit" disabled={submitting}>
              {submitting ? 'Signing in…' : 'Sign in'}
            </Button>
            <p className="login-page__footer-text">
              Don't have an account?{' '}
              <Link to="/signup">Sign up</Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
