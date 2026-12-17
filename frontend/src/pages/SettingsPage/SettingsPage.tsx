import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card/Card'
import { Button } from '@/components/ui/Button/Button'
import { Input } from '@/components/ui/Input/Input'
import { supabase } from '@/lib/supabase'
import { useCurrency, SUPPORTED_CURRENCIES, type SupportedCurrency } from '@/context/CurrencyContext'
import { Stack } from '@/components/layout/Stack/Stack'
import { StackItem } from '@/components/layout/Stack/Stack.components'
import { PayCycleCard } from './components/PayCycleCard/PayCycleCard'
import './SettingsPage.scss'

export function SettingsPage() {
  const { currency, setCurrency } = useCurrency()
  const [selectedCurrency, setSelectedCurrency] = useState<SupportedCurrency>(currency)

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isPwPending, setIsPwPending] = useState(false)
  const [pwError, setPwError] = useState<string | null>(null)
  const [pwSuccess, setPwSuccess] = useState(false)

  const passwordsMatch = confirmPassword === '' || newPassword === confirmPassword
  const isUpdateDisabled =
    !newPassword || !confirmPassword || newPassword !== confirmPassword || isPwPending

  async function handleUpdatePassword() {
    if (isUpdateDisabled) return
    setIsPwPending(true)
    setPwError(null)
    setPwSuccess(false)
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    setIsPwPending(false)
    if (error) {
      setPwError(error.message)
    } else {
      setPwSuccess(true)
      setNewPassword('')
      setConfirmPassword('')
    }
  }

  return (
    <Stack direction="column" gap={0} className="settings-page">
      <div className="settings-page__background" aria-hidden="true" />

      <Stack direction="column" gap="var(--cl-size-space-3)" className="settings-page__header">
        <h1 className="settings-page__title">User Settings</h1>
      </Stack>

      <StackItem className="settings-page__content">
        <div className="settings-page__grid">
          <Card>
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
              <CardDescription>Update your Supabase account password</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="settings-page__field">
                <label className="settings-page__label">New Password</label>
                <Input
                  type="password"
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => { setNewPassword(e.target.value); setPwSuccess(false); setPwError(null) }}
                />
              </div>
              <div className="settings-page__field">
                <label className="settings-page__label">Confirm Password</label>
                <Input
                  type="password"
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); setPwSuccess(false); setPwError(null) }}
                />
                {!passwordsMatch && (
                  <span className="settings-page__field-error">Passwords do not match</span>
                )}
              </div>
              {pwError && <p className="settings-page__form-error">{pwError}</p>}
              {pwSuccess && <p className="settings-page__form-success">Password updated successfully</p>}
            </CardContent>
            <CardFooter className="settings-page__footer--end">
              <Button size="sm" disabled={isUpdateDisabled} onClick={handleUpdatePassword}>
                {isPwPending ? 'Updating...' : 'Update Password'}
              </Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Default Currency</CardTitle>
              <CardDescription>Set the currency used across the dashboard</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="settings-page__currency-options">
                {SUPPORTED_CURRENCIES.map(c => (
                  <button
                    key={c}
                    className={cn(
                      'settings-page__currency-option',
                      selectedCurrency === c && 'settings-page__currency-option--active',
                    )}
                    onClick={() => setSelectedCurrency(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </CardContent>
            <CardFooter className="settings-page__footer--end">
              <Button
                size="sm"
                disabled={selectedCurrency === currency}
                onClick={() => setCurrency(selectedCurrency)}
              >
                Save Currency
              </Button>
            </CardFooter>
          </Card>

          <PayCycleCard />

          <Card>
            <CardHeader>
              <CardTitle>Export Transactions</CardTitle>
              <CardDescription>Download your transaction history</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="settings-page__export-hint">
                Export all transactions as a CSV or JSON file.
              </p>
            </CardContent>
            <CardFooter>
              <Button size="sm" variant="secondary">Export as CSV</Button>
              <Button size="sm" variant="outline">Export as JSON</Button>
            </CardFooter>
          </Card>
        </div>
      </StackItem>
    </Stack>
  )
}
