import { Navigate, Route, Routes } from 'react-router-dom'
import { useApp } from '../state/AppContext'
import { ToastStack } from '../components/ui'
import { Login } from '../pages/Login'
import { AdminLayout } from '../pages/admin/AdminLayout'
import { AdminDashboard } from '../pages/admin/Dashboard'
import { AdminMerchants } from '../pages/admin/Merchants'
import { AdminProducts } from '../pages/admin/Products'
import { AdminCatalog } from '../pages/admin/Catalog'
import { AdminCategories } from '../pages/admin/Categories'
import { AdminSpecs } from '../pages/admin/Specs'
import { AdminOffers } from '../pages/admin/Offers'
import { AdminSkuReview } from '../pages/admin/SkuReview'
import { AdminOrders } from '../pages/admin/Orders'
import { AdminReviews } from '../pages/admin/Reviews'
import { AdminCustomers } from '../pages/admin/Customers'
import { AdminPermissions } from '../pages/admin/Permissions'
import { AdminSettings } from '../pages/admin/Settings'
import { AdminAlgorithm } from '../pages/admin/Algorithm'
import { AdminProcurement } from '../pages/admin/Procurement'
import { AdminOrderCreate } from '../pages/admin/OrderCreate'
import { AdminAudit } from '../pages/admin/Audit'

export const AdminApp = () => {
  const { user, toasts, dismiss } = useApp()

  if (!user) {
    return (
      <>
        <Login mode="admin" />
        <ToastStack toasts={toasts} onDismiss={dismiss} />
      </>
    )
  }

  return (
    <>
      <Routes>
        <Route path="/" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="merchants" element={<AdminMerchants />} />
          <Route path="catalog" element={<AdminCatalog />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="specs" element={<AdminSpecs />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="offers" element={<AdminOffers />} />
          <Route path="sku-review" element={<AdminSkuReview />} />
          <Route path="quotes" element={<Navigate to="/offers" replace />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="orders/new" element={<AdminOrderCreate />} />
          <Route path="procurement" element={<AdminProcurement />} />
          <Route path="reviews" element={<AdminReviews />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="users" element={<Navigate to="/permissions" replace />} />
          <Route path="permissions" element={<AdminPermissions />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="algorithm" element={<AdminAlgorithm />} />
          <Route path="audit" element={<AdminAudit />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastStack toasts={toasts} onDismiss={dismiss} />
    </>
  )
}
