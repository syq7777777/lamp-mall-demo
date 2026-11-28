import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import './styles/tokens.css'
import './styles/base.css'
import './styles/customer.css'
import './styles/merchant.css'
import './styles/web.css'
import { AppProvider } from './state/AppContext'
import { configureSessionScope } from './api'
import { bootstrapCloud } from './api/cloudSync'
import { MerchantApp } from './apps/MerchantApp'

// 商家端使用独立的商家登录态，与顾客端互不覆盖
configureSessionScope('merchant')

bootstrapCloud().finally(() => {
  createRoot(document.getElementById('merchant-root')!).render(
    <StrictMode>
      <AppProvider>
        <HashRouter>
          <MerchantApp />
        </HashRouter>
      </AppProvider>
    </StrictMode>,
  )
})
