import { Routes, Route } from 'react-router'
import { AppLayout } from '@/components/layout/AppLayout/AppLayout'
import { ProtectedRoute } from '@/components/ProtectedRoute/ProtectedRoute'
import { LoginPage } from '@/pages/LoginPage/LoginPage'
import { SignupPage } from '@/pages/SignupPage/SignupPage'
import { DashboardPage } from '@/pages/DashboardPage/DashboardPage'
import { TransactionsPage } from '@/pages/TransactionsPage/TransactionsPage'
import { CategoriesPage } from '@/pages/CategoriesPage/CategoriesPage'
import { CardsPage } from '@/pages/CardsPage/CardsPage'
import { SettingsPage } from '@/pages/SettingsPage/SettingsPage'
import { AnalyticsPage } from '@/pages/AnalyticsPage/AnalyticsPage'
import { BudgetPage } from '@/pages/BudgetPage/BudgetPage'
import { AccountsPage } from '@/pages/AccountsPage/AccountsPage'
import { AccountDetailPage } from '@/pages/AccountDetailPage/AccountDetailPage'
import { CategoryDetailPage } from '@/pages/CategoryDetailPage/CategoryDetailPage'
import { ForecastPage } from '@/pages/ForecastPage/ForecastPage'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="transactions" element={<TransactionsPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="categories/:id" element={<CategoryDetailPage />} />
          <Route path="accounts" element={<AccountsPage />} />
          <Route path="accounts/:id" element={<AccountDetailPage />} />
          <Route path="cards" element={<CardsPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="budgets" element={<BudgetPage />} />
          <Route path="forecast" element={<ForecastPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Route>
    </Routes>
  )
}
