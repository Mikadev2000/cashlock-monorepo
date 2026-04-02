import { Routes, Route } from 'react-router'
import { AppLayout } from '@/components/layout/AppLayout/AppLayout'
import { ProtectedRoute } from '@/components/ProtectedRoute/ProtectedRoute'
import { LoginPage } from '@/pages/LoginPage/LoginPage'
import { SignupPage } from '@/pages/SignupPage/SignupPage'
import { DashboardPage } from '@/pages/DashboardPage/DashboardPage'
import { TransactionsPage } from '@/pages/TransactionsPage/TransactionsPage'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="transactions" element={<TransactionsPage />} />
          <Route path="budgets" element={<div>Budgets</div>} />
          <Route path="cards" element={<div>Cards</div>} />
        </Route>
      </Route>
    </Routes>
  )
}
