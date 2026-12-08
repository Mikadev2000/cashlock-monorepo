import { useMemo, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router'
import { ArrowLeft, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/Button/Button'
import { AccountBalanceChart } from '@/components/charts/AccountBalanceChart/AccountBalanceChart'
import { CardBreakdownChart } from '@/components/charts/CardBreakdownChart/CardBreakdownChart'
import { useAccounts, ACCOUNT_TYPE_LABELS } from '@/api/reference'
import { useCurrency } from '@/context/CurrencyContext'
import { Stack } from '@/components/layout/Stack/Stack'
import { StackItem } from '@/components/layout/Stack/Stack.components'
import './AccountDetailPage.scss'

export function AccountDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data: accounts = [], isLoading } = useAccounts()
  const { currency } = useCurrency()

  const account = useMemo(() => accounts.find(a => a.id === id) ?? null, [accounts, id])

  const fmt = useCallback(
    (amount: number) =>
      new Intl.NumberFormat('en', { style: 'currency', currency }).format(amount),
    [currency],
  )

  const handleBack = useCallback(() => navigate('/accounts'), [navigate])

  if (!isLoading && !account) {
    return (
      <Stack direction="column" gap={0} className="account-detail-page">
        <div className="account-detail-page__background" />
        <StackItem className="account-detail-page__content">
          <div className="account-detail-page__empty">
            <Wallet size={40} className="account-detail-page__empty-icon" />
            <h3 className="account-detail-page__empty-title">Account not found</h3>
            <p className="account-detail-page__empty-text">
              This account may have been archived or removed.
            </p>
            <Button variant="outline" size="sm" onClick={handleBack}>
              <ArrowLeft size={14} />
              Back to Accounts
            </Button>
          </div>
        </StackItem>
      </Stack>
    )
  }

  return (
    <Stack direction="column" gap={0} className="account-detail-page">
      <div className="account-detail-page__background" />

      <Stack direction="column" gap="var(--cl-size-space-3)" className="account-detail-page__header">
        <Button
          variant="ghost"
          size="sm"
          className="account-detail-page__back"
          onClick={handleBack}
        >
          <ArrowLeft size={14} />
          Back to Accounts
        </Button>

        {account && (
          <Stack justifyContent="space-between" alignItems="flex-start" gap="var(--cl-size-space-4)" className="account-detail-page__header-row">
            <div className="account-detail-page__title-group">
              <h1 className="account-detail-page__title">{account.name}</h1>
              <div className="account-detail-page__meta">
                <span className="account-detail-page__type-badge">
                  {ACCOUNT_TYPE_LABELS[account.type]}
                </span>
                {account.institution && (
                  <span className="account-detail-page__institution">{account.institution}</span>
                )}
              </div>
            </div>
            <div className="account-detail-page__balance-group">
              <span className="account-detail-page__balance-label">Current balance</span>
              <span
                className={
                  account.currentBalance >= 0
                    ? 'account-detail-page__balance--positive'
                    : 'account-detail-page__balance--negative'
                }
              >
                {fmt(account.currentBalance)}
              </span>
            </div>
          </Stack>
        )}
      </Stack>

      <StackItem className="account-detail-page__content">
        {account && (
          <div className="account-detail-page__grid">
            <AccountBalanceChart accountId={account.id} />
            <CardBreakdownChart accountId={account.id} />
          </div>
        )}
      </StackItem>
    </Stack>
  )
}
