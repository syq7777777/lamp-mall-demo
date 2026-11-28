import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { Icon, type IconName } from '../../components/Icon'
import { useApp } from '../../state/AppContext'
import * as api from '../../api'

const moduleForPath = (path: string) => {
  const key = path.replace(/^\//, '').split('/')[0]
  if (!key) return ''
  if (key === 'permissions') return 'users'
  if (key === 'orders') return 'orders'
  return key
}

const links: { to: string; label: string; icon: IconName; end?: boolean; badge?: boolean }[] = [  { to: '/', label: '审核概览', icon: 'grid', end: true },
  { to: '/merchants', label: '商家资质', icon: 'shield' },
  { to: '/catalog', label: '商品管理', icon: 'box' },
  { to: '/categories', label: '商品分类', icon: 'tag' },
  { to: '/specs', label: '商品规格', icon: 'sliders' },
  { to: '/products', label: '商品审核', icon: 'check' },
  { to: '/offers', label: '报价审核', icon: 'tag' },
  { to: '/sku-review', label: 'SKU审核', icon: 'check' },
  { to: '/quotes', label: '报价提醒', icon: 'alert' },
  { to: '/orders', label: '订单管理', icon: 'receipt' },
  { to: '/procurement', label: '采购管理', icon: 'truck' },
  { to: '/reviews', label: '商品评论', icon: 'star', badge: true },
  { to: '/customers', label: '客户管理', icon: 'user' },
  { to: '/users', label: '账号权限', icon: 'lock' },
  { to: '/permissions', label: '权限管理', icon: 'lock' },
  { to: '/settings', label: '轮播/二维码', icon: 'camera' },
  { to: '/audit', label: '审计日志', icon: 'file' },
]

export const AdminLayout = () => {
  const { user, logout, toast } = useApp()
  const location = useLocation()
  const navigate = useNavigate()
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    api.listAdminReviews().then((rows) => setUnread(rows.length)).catch(() => setUnread(0))
  }, [])

  return (
    <div className="admin admin-platform">
      <aside className="admin-side">
        <div className="admin-brand">
          <span className="admin-logo">
            <Icon name="shield" size={18} />
          </span>
          <span>
            <strong>LUMINA</strong>
            <em>平台管理端</em>
          </span>
        </div>

        <div className="admin-shop">
          <span className="admin-shop-avatar">平</span>
          <div>
            <strong>平台审核中心</strong>
            <span className="admin-shop-status">
              <span className="badge badge-amber badge-dot">管理员</span>
            </span>
          </div>
        </div>

        <nav className="admin-nav">
          {links.map((link) => {
            const key = moduleForPath(link.to)
            const denied = Boolean(user?.permissions?.length && key && !user.permissions.includes(key))
            return (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={(e) => {
                  if (denied) { e.preventDefault(); toast('当前账号没有该模块权限', 'error') }
                }}
                className={({ isActive }) => `admin-nav-item ${isActive && !denied ? 'active' : ''} ${denied ? 'disabled' : ''}`}
              >
                <Icon name={link.icon} size={18} />
                <span>{link.label}</span>
                {link.badge && unread > 0 ? <span className="nav-badge">{unread}</span> : null}
              </NavLink>
            )
          })}
        </nav>

        <div className="admin-side-foot">
          <div className="admin-account">
            <span className="admin-avatar">
              <Icon name="shield" size={15} />
            </span>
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
        {user?.permissions?.length && moduleForPath(location.pathname) && !user.permissions.includes(moduleForPath(location.pathname)) ? (
          <div className="admin-page">
            <h1>无权限访问</h1>
            <p className="muted">当前账号没有该模块权限，请联系超级管理员调整。</p>
          </div>
        ) : (
          <Outlet />
        )}
      </div>
    </div>
  )
}
