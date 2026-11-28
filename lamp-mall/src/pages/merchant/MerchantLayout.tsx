import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import * as api from '../../api'
import type { Merchant } from '../../types'
import { Icon, type IconName } from '../../components/Icon'
import { StatusBadge } from '../../components/ui'
import { useApp } from '../../state/AppContext'

const links: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/', label: '经营概览', icon: 'grid', end: true },
  { to: '/qualification', label: '资质入驻', icon: 'shield' },
  { to: '/products', label: '商品管理', icon: 'box' },
  { to: '/offers', label: '规格与报价', icon: 'tag' },
  { to: '/orders', label: '订单履约', icon: 'receipt' },
  { to: '/reviews', label: '商品评论', icon: 'star' },
]

export const MerchantLayout = () => {
  const { user, logout } = useApp()
  const navigate = useNavigate()
  const [merchant, setMerchant] = useState<Merchant | null>(null)

  useEffect(() => {
    api.getMerchantContext().then((ctx) => setMerchant(ctx.merchant)).catch(() => undefined)
  }, [])

  return (
    <div className="admin">
      <aside className="admin-side">
        <div className="admin-brand">
          <span className="admin-logo">
            <Icon name="lamp" size={18} />
          </span>
          <span>
            <strong>LUMINA</strong>
            <em>商家工作台</em>
          </span>
        </div>

        <div className="admin-shop">
          <span className="admin-shop-avatar">{(merchant?.brand ?? '商').slice(0, 1)}</span>
          <div>
            <strong>{merchant?.brand ?? '加载中'}</strong>
            <span className="admin-shop-status">
              {merchant ? <StatusBadge kind="merchant" status={merchant.status} /> : null}
            </span>
          </div>
        </div>

        <nav className="admin-nav">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon name={link.icon} size={18} />
              <span>{link.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="admin-side-foot">
          <div className="admin-account">
            <span className="admin-avatar"><Icon name="user" size={15} /></span>
            <span>
              <strong>{user?.name}</strong>
              <em>{user?.phone}</em>
            </span>
            <button
              className="icon-btn"
              aria-label="退出登录"
              onClick={() => {
                void logout()
                navigate('/')
              }}
            >
              <Icon name="logout" size={17} />
            </button>
          </div>
        </div>
      </aside>

      <div className="admin-main">
        <Outlet />
      </div>
    </div>
  )
}
