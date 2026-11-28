import { Navigate, Route, Routes } from 'react-router-dom'
import { useApp } from '../state/AppContext'
import { ToastStack } from '../components/ui'
import { Login } from '../pages/Login'
import { MerchantLayout } from '../pages/merchant/MerchantLayout'
import { MerchantDashboard } from '../pages/merchant/Dashboard'
import { MerchantQualification } from '../pages/merchant/Qualification'
import { MerchantCatalog } from '../pages/merchant/Catalog'
import { MerchantReviews } from '../pages/merchant/Reviews'
import { MerchantProductEditor } from '../pages/merchant/ProductEditor'
import { MerchantOffers } from '../pages/merchant/Offers'
import { MerchantOrders } from '../pages/merchant/Orders'
import { MerchantOrderDetail } from '../pages/merchant/OrderDetail'

export const MerchantApp = () => {
  const { user, toasts, dismiss } = useApp()

  if (!user) {
    return (
      <>
        <Login mode="merchant" />
        <ToastStack toasts={toasts} onDismiss={dismiss} />
      </>
    )
  }

  return (
    <>
      <Routes>
        <Route path="/" element={<MerchantLayout />}>
          <Route index element={<MerchantDashboard />} />
          <Route path="qualification" element={<MerchantQualification />} />
          <Route path="products" element={<MerchantCatalog />} />
          <Route path="products/new" element={<MerchantProductEditor />} />
          <Route path="products/:id" element={<MerchantProductEditor />} />
          <Route path="offers" element={<MerchantOffers />} />
          <Route path="orders" element={<MerchantOrders />} />
          <Route path="reviews" element={<MerchantReviews />} />
          <Route path="orders/:id" element={<MerchantOrderDetail />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastStack toasts={toasts} onDismiss={dismiss} />
    </>
  )
}
