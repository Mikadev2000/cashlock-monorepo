import { useState } from 'react'
import logo from '@/assets/ic_cashlock_logo.png'
import { Link, Navigate } from 'react-router'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/Button/Button'
import { Input } from '@/components/ui/Input/Input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card/Card'
import './SignupPage.scss'

export function SignupPage() {
  const { session, loading } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  if (loading) return null
  if (session) return <Navigate to="/" replace />

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    const { error } = await supabase.auth.signUp({ email, password })

    if (error) {
      setError(error.message)
      setSubmitting(false)
    } else {
      setSubmitted(true)
    }
  }

  return (
    <div className="signup-page">
      <Card className="signup-page__card">
        <CardHeader>
          <div className="signup-page__brand">
            <img src={logo} alt="" className="signup-page__logo" />
            <span className="signup-page__brand-name">Cashlock</span>
          </div>
          <CardTitle>Create an account</CardTitle>
          <CardDescription>Enter your details to get started</CardDescription>
        </CardHeader>
        <CardContent>
          {submitted ? (
            <div className="signup-page__confirmation">
              <p>
                Check your email — we sent a confirmation link to <strong>{email}</strong>.
              </p>
              <p>
                Once confirmed you can <Link to="/login">sign in</Link>.
              </p>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="signup-page__form">
              <div className="signup-page__field">
                <label htmlFor="email" className="signup-page__label">Email</label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="signup-page__field">
                <label htmlFor="password" className="signup-page__label">Password</label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className="signup-page__field">
                <label htmlFor="confirm" className="signup-page__label">Confirm password</label>
                <Input
                  id="confirm"
                  type="password"
                  placeholder="••••••••"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </div>
              {error && <p className="signup-page__error">{error}</p>}
              <Button type="submit" className="signup-page__submit" disabled={submitting}>
                {submitting ? 'Creating account…' : 'Create account'}
              </Button>
              <p className="signup-page__footer-text">
                Already have an account?{' '}
                <Link to="/login">Sign in</Link>
              </p>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
