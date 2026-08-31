import { Link, useLocation } from 'react-router'
import './Breadcrumb.scss'

const PAGE_LABELS: Record<string, string> = {
  '/': 'Dashboard',
  '/transactions': 'Transactions',
  '/categories': 'Categories & Brands',
  '/cards': 'Cards',
  '/analytics': 'Analytics',
  '/forecast': 'Forecast',
  '/budgets': 'Budgets',
  '/accounts': 'Accounts',
}

const HIDDEN_PATHS = new Set(['/settings'])

export function Breadcrumb() {
  const { pathname } = useLocation()
  const currentLabel = PAGE_LABELS[pathname] ?? pathname

  if (HIDDEN_PATHS.has(pathname)) return null

  return (
    <nav className="breadcrumb" aria-label="Breadcrumb">
      <ol className="breadcrumb__list">
        <li className="breadcrumb__item">
          <Link to="/" className="breadcrumb__link">Home</Link>
        </li>
        <li className="breadcrumb__separator" aria-hidden="true">/</li>
        <li className="breadcrumb__item breadcrumb__item--current" aria-current="page">
          {currentLabel}
        </li>
      </ol>
    </nav>
  )
}
