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

const queryClient = new QueryClient()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <CurrencyProvider>
        <ToastProvider>
          <ServerStatusProvider>
            <BrowserRouter>
              <QueryClientProvider client={queryClient}>
                <TooltipProvider>
                  <AuthProvider>
                    <App />
                    <Toaster />
                  </AuthProvider>
                </TooltipProvider>
              </QueryClientProvider>
            </BrowserRouter>
          </ServerStatusProvider>
        </ToastProvider>
      </CurrencyProvider>
    </ThemeProvider>
  </StrictMode>,
)
