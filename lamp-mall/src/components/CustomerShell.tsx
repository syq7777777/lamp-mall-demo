import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useState, type ReactNode, type FormEvent } from 'react'
import { Icon, type IconName } from './Icon'
import { useApp } from '../state/AppContext'

export const Brand = ({ light = false }: { light?: boolean }) => (
  <div className={`brand ${light ? 'brand-light' : ''}`}>
    <span className="brand-mark" aria-hidden="true">
      <Icon name="lamp" size={17} strokeWidth={1.6} />
    </span>
    <span className="brand-text">
      <strong>LUMINA</strong>
      <span>灯具商城</span>
    </span>
  </div>
)

export const TopBar = ({
  title,
  back,
  right,
  transparent,
}: {
  title?: string
  back?: boolean
  right?: ReactNode
  transparent?: boolean
}) => {
  const navigate = useNavigate()
  return (
    <header className={`topbar ${transparent ? 'topbar-clear' : ''}`}>
      <div className="topbar-left">
        {back ? (
          <button className="icon-btn" onClick={() => navigate(-1)} aria-label="返回">
            <Icon name="arrowLeft" size={22} />
          </button>
        ) : (
          <Brand />
        )}
      </div>
      {title ? <div className="topbar-title">{title}</div> : null}
      <div className="topbar-right">{right}</div>
    </header>
  )
}

const navItems: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/', label: '首页', icon: 'home', end: true },
  { to: '/search', label: '选购', icon: 'search' },
  { to: '/image-search', label: '以图搜图', icon: 'camera' },
  { to: '/orders', label: '订单', icon: 'receipt' },
  { to: '/me', label: '我的', icon: 'user' },
]

export const BottomNav = () => {
  const { pathname } = useLocation()
  return (
    <nav className="bottom-nav" aria-label="移动端主导航">
      {navItems.map((item) => {
        const isActive = item.end
          ? pathname === item.to
          : pathname.startsWith(item.to)
        return (
          <NavLink key={item.to} to={item.to} className={`nav-item ${isActive ? 'active' : ''}`}>
            <Icon name={item.icon} size={21} filled={isActive} strokeWidth={isActive ? 2 : 1.6} />
            <span>{item.label}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}

const SiteHeader = () => {
  const { user } = useApp()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [keyword, setKeyword] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    navigate(`/search?kw=${encodeURIComponent(keyword.trim())}`)
  }

  const links = [
    { to: '/', label: '首页', end: true },
    { to: '/search', label: '全部灯具' },
    { to: '/image-search', label: '以图搜图' },
    { to: '/orders', label: '我的订单' },
  ]

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link to="/" className="site-logo">
          <Brand />
        </Link>

        <nav className="site-nav" aria-label="主导航">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `site-nav-link ${isActive || (link.to !== '/' && pathname.startsWith(link.to)) ? 'active' : ''}`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="site-header-right">
          <form className="site-search" onSubmit={submit}>
            <Icon name="search" size={16} />
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜索灯具 / 空间 / 色温"
              aria-label="搜索灯具"
            />
          </form>
          <Link to={user ? '/me' : '/login'} className="site-account">
            <Icon name={user ? 'user' : 'lock'} size={16} />
            <span>{user?.name ?? '登录'}</span>
          </Link>
          <Link to="/search" className="site-search-mobile" aria-label="搜索">
            <Icon name="search" size={20} />
          </Link>
        </div>
      </div>
    </header>
  )
}

const SiteFooter = () => (
  <footer className="site-footer">
    <div className="site-footer-inner">
      <div className="footer-brand">
        <Brand light />
        <p>
          按空间、参数与图片找灯，比较不同商家的真实报价。课程作业演示项目，支付为模拟收银台。
        </p>
      </div>
      <div className="footer-links">
        <div>
          <h4>选购</h4>
          <Link to="/search">全部灯具</Link>
          <Link to="/search?cat=pendant">吊灯</Link>
          <Link to="/search?cat=floor">落地灯</Link>
          <Link to="/search?cat=ceiling">吸顶灯</Link>
        </div>
        <div>
          <h4>发现</h4>
          <Link to="/image-search">以图搜图</Link>
          <Link to="/orders">我的订单</Link>
          <Link to="/me">个人中心</Link>
        </div>
      </div>
    </div>
    <div className="site-footer-bottom">
      <span>© 2026 LUMINA 灯具商城 · 第 28 组课程作业</span>
      <span>顾客端、商家端与平台管理端共用同一份本地演示数据</span>
    </div>
  </footer>
)

export const CustomerShell = ({
  children,
  footer = true,
  nav = true,
}: {
  children: ReactNode
  footer?: boolean
  nav?: boolean
}) => (
  <div className="site">
    <SiteHeader />
    <main className="site-main">{children}</main>
    {footer ? <SiteFooter /> : null}
    {nav ? <BottomNav /> : null}
  </div>
)
