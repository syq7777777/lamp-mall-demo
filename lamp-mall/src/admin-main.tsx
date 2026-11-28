import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import './styles/tokens.css'
import './styles/base.css'
import './styles/customer.css'
import './styles/merchant.css'
import './styles/web.css'
import './styles/admin.css'
import { AppProvider } from './state/AppContext'
import { configureSessionScope } from './api'
import { bootstrapCloud } from './api/cloudSync'
import { AdminApp } from './apps/AdminApp'

// 平台管理端使用独立的管理员登录态
configureSessionScope('admin')

bootstrapCloud().finally(() => {
  createRoot(document.getElementById('admin-root')!).render(
    <StrictMode>
      <AppProvider>
        <HashRouter>
          <AdminApp />
        </HashRouter>
      </AppProvider>
    </StrictMode>,
  )
})
