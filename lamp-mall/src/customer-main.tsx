import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './styles/tokens.css'
import './styles/base.css'
import './styles/customer.css'
import './styles/merchant.css'
import './styles/web.css'
import { AppProvider } from './state/AppContext'
import { configureSessionScope } from './api'
import { bootstrapCloud } from './api/cloudSync'
import App from './App'

// 顾客端默认使用顾客登录态（与商家端独立）
configureSessionScope('customer')

bootstrapCloud().finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <AppProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </AppProvider>
    </StrictMode>,
  )
})
