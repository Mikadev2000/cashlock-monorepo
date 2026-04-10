import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card/Card'
import { Button } from '@/components/ui/Button/Button'
import { Input } from '@/components/ui/Input/Input'
import './SettingsPage.scss'

const CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'AUD']

export function SettingsPage() {
  const [selectedCurrency, setSelectedCurrency] = useState('USD')

  return (
    <div className="settings-page">
      <div className="settings-page__header">
        <h1 className="settings-page__title">User Settings</h1>
      </div>

      <div className="settings-page__content">
        <div className="settings-page__grid">
          <Card>
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
              <CardDescription>Update your Supabase account password</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="settings-page__field">
                <label className="settings-page__label">New Password</label>
                <Input type="password" placeholder="Enter new password" />
              </div>
              <div className="settings-page__field">
                <label className="settings-page__label">Confirm Password</label>
                <Input type="password" placeholder="Confirm new password" />
              </div>
            </CardContent>
            <CardFooter>
              <Button size="sm">Update Password</Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Default Currency</CardTitle>
              <CardDescription>Set the currency used across the dashboard</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="settings-page__currency-options">
                {CURRENCIES.map(currency => (
                  <button
                    key={currency}
                    className={cn(
                      'settings-page__currency-option',
                      selectedCurrency === currency && 'settings-page__currency-option--active',
                    )}
                    onClick={() => setSelectedCurrency(currency)}
                  >
                    {currency}
                  </button>
                ))}
              </div>
            </CardContent>
            <CardFooter>
              <Button size="sm">Save Currency</Button>
            </CardFooter>
          </Card>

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
      </div>
    </div>
  )
}
