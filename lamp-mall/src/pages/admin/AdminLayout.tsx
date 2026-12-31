import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { Icon, type IconName } from '../../components/Icon'
import { useApp } from '../../state/AppContext'
import * as api from '../../api'

const moduleForPath = (path: string) => {
  const key = path.replace(/^\//, '').split('/')[0]
  if (!key) return ''
  if (key === 'permissions') return 'users'
  if (key === 'orders') return 'orders'
  if (key === 'algorithm') return 'settings'
  return key
}

const links: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/', label: '审核概览', icon: 'grid', end: true },
  { to: '/permissions', label: '账号权限', icon: 'lock' },
  { to: '/customers', label: '客户管理', icon: 'user' },
  { to: '/catalog', label: '商品管理', icon: 'box' },
  { to: '/merchants', label: '商家资质', icon: 'shield' },
  { to: '/products', label: '商品审核', icon: 'check' },
  { to: '/categories', label: '商品分类', icon: 'tag' },
  { to: '/specs', label: '商品规格', icon: 'sliders' },
  { to: '/reviews', label: '商品评论', icon: 'star' },
  { to: '/offers', label: '报价审核', icon: 'tag' },
  { to: '/sku-review', label: 'SKU审核', icon: 'check' },
  { to: '/orders', label: '订单管理', icon: 'receipt' },
  { to: '/procurement', label: '采购管理', icon: 'truck' },
  { to: '/settings', label: '展示规则', icon: 'camera' },
  { to: '/algorithm', label: '图搜算法', icon: 'search' },
  { to: '/audit', label: '审计日志', icon: 'file' },
]

export const AdminLayout = () => {
  const { user, logout, toast } = useApp()
  const location = useLocation()
  const navigate = useNavigate()
  const [quoteNotice, setQuoteNotice] = useState(0)
  const lastQuoteCount = useRef(0)
  const [reviewUnread, setReviewUnread] = useState(0)
  const [reviewNotice, setReviewNotice] = useState(0)
  const lastReviewUnread = useRef(0)
  const onReviewsRef = useRef(false)
  const REVIEW_READ_KEY = 'lumina.admin.reviewsReadAt'

  useEffect(() => {
    const onReviews = location.pathname === '/reviews' || location.pathname.startsWith('/reviews/')
    onReviewsRef.current = onReviews
    if (onReviews) {
      setReviewUnread(0)
      setReviewNotice(0)
      lastReviewUnread.current = 0
      window.localStorage.setItem(REVIEW_READ_KEY, String(Date.now()))
    }
  }, [location.pathname])

  useEffect(() => {
    let cancelled = false
    const check = () => {
      if (!user) return
      api.listAdminOffers().then((rows) => {
        if (cancelled) return
        const pending = rows.filter((row) => row.offer.status === 'pending').length
        if (pending > lastQuoteCount.current) setQuoteNotice(pending)
        lastQuoteCount.current = pending
      }).catch(() => {})
      if (onReviewsRef.current) {
        setReviewUnread(0)
        lastReviewUnread.current = 0
        return
      }
      const storedReadAt = window.localStorage.getItem(REVIEW_READ_KEY)
      if (!storedReadAt) {
        window.localStorage.setItem(REVIEW_READ_KEY, String(Date.now()))
        setReviewUnread(0)
        lastReviewUnread.current = 0
        return
      }
      const readAt = Number(storedReadAt) || 0
      api.countUnreadAdminReviews(new Date(readAt).toISOString()).then((unread) => {
        if (cancelled) return
        setReviewUnread(unread)
        if (unread > lastReviewUnread.current) setReviewNotice(unread)
        lastReviewUnread.current = unread
      }).catch(() => {})
    }
    check()
    const timer = window.setInterval(check, 30000)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [user])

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
                {link.to === '/reviews' && reviewUnread > 0 ? (
                  <span className="nav-badge">{reviewUnread > 99 ? '99+' : reviewUnread}</span>
                ) : null}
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
        {quoteNotice > 0 ? (
          <div
            role="status"
            style={{
              position: 'fixed',
              top: 16,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 200,
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: '12px 16px',
              borderRadius: 12,
              border: '1px solid #f0c27a',
              background: '#fff7e8',
              boxShadow: '0 12px 32px rgba(40, 28, 8, .16)',
              color: '#7a4a12',
              fontSize: 13,
            }}
          >
            <Icon name="alert" size={17} />
            <strong>有 {quoteNotice} 条新报价待审核</strong>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                setQuoteNotice(0)
                navigate('/offers')
              }}
            >
              去审核
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => setQuoteNotice(0)}>稍后</button>
          </div>
        ) : null}
        {reviewNotice > 0 ? (
          <div
            role="status"
            style={{
              position: 'fixed',
              top: quoteNotice > 0 ? 76 : 16,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 200,
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: '12px 16px',
              borderRadius: 12,
              border: '1px solid #8fc4e8',
              background: '#eef7ff',
              boxShadow: '0 12px 32px rgba(24, 66, 100, .16)',
              color: '#24577b',
              fontSize: 13,
            }}
          >
            <Icon name="star" size={17} />
            <strong>有 {reviewNotice} 条新评论未读</strong>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                setReviewNotice(0)
                navigate('/reviews')
              }}
            >
              去查看
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => setReviewNotice(0)}>稍后</button>
          </div>
        ) : null}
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
