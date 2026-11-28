import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { useApp } from './state/AppContext'
import { CustomerShell } from './components/CustomerShell'
import { ToastStack } from './components/ui'
import { Home } from './pages/customer/Home'
import { Search } from './pages/customer/Search'
import { ImageSearchPage } from './pages/customer/ImageSearchPage'
import { ProductDetail } from './pages/customer/ProductDetail'
import { Orders } from './pages/customer/Orders'
import { OrderDetail } from './pages/customer/OrderDetail'
import { Me } from './pages/customer/Me'
import { Login } from './pages/Login'

const CustomerFrame = () => (
  <CustomerShell>
    <Outlet />
  </CustomerShell>
)

const CustomerPlain = () => (
  <CustomerShell nav={false} footer={false}>
    <Outlet />
  </CustomerShell>
)

const RequireCustomer = () => {
  const { user } = useApp()
  const location = useLocation()
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />
  return <Outlet />
}

const AppShell = () => {
  const { toasts, dismiss } = useApp()
  return (
    <>
      <Routes>
        <Route element={<CustomerFrame />}>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/image-search" element={<ImageSearchPage />} />
        </Route>

        <Route element={<CustomerPlain />}>
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route element={<RequireCustomer />}>
            <Route path="/checkout/:offerId" element={<Navigate to="/" replace />} />
            <Route path="/pay/:orderId" element={<Navigate to="/" replace />} />
            <Route path="/orders/:id" element={<OrderDetail />} />
          </Route>
        </Route>

        <Route element={<CustomerFrame />}>
          <Route element={<RequireCustomer />}>
            <Route path="/orders" element={<Orders />} />
            <Route path="/me" element={<Me />} />
          </Route>
        </Route>

        <Route path="/login" element={<Login mode="customer" />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastStack toasts={toasts} onDismiss={dismiss} />
    </>
  )
}

const App = () => <AppShell />

export default App
