import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ModuleRegistry, AllCommunityModule } from 'ag-charts-community'
import { TooltipProvider } from '@/components/ui/Tooltip/Tooltip'
import { AuthProvider } from '@/context/AuthContext'
import { ThemeProvider } from '@/context/ThemeContext'
import { CurrencyProvider } from '@/context/CurrencyContext'
import { ToastProvider } from '@/context/ToastContext'
import { ServerStatusProvider } from '@/context/ServerStatusContext'
import { Toaster } from '@/components/ui/Toast/Toast'
import App from './App'
import './main.scss'

ModuleRegistry.registerModules([AllCommunityModule])

const queryClient = new QueryClient({
  defaultOptions: {
    // Serve cached data on navigation without refetching; mutations still invalidate immediately
    queries: { staleTime: 60 * 1000 },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <CurrencyProvider>
        <ToastProvider>
          <BrowserRouter>
            <QueryClientProvider client={queryClient}>
              <ServerStatusProvider>
                <TooltipProvider>
                  <AuthProvider>
                    <App />
                    <Toaster />
                  </AuthProvider>
                </TooltipProvider>
              </ServerStatusProvider>
            </QueryClientProvider>
          </BrowserRouter>
        </ToastProvider>
      </CurrencyProvider>
    </ThemeProvider>
  </StrictMode>,
)
