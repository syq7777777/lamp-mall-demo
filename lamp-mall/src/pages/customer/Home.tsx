import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import * as api from '../../api'
import type { Category } from '../../types'
import type { ProductCardView } from '../../lib/catalog'
import { ProductCard } from '../../components/ProductCard'
import { Icon } from '../../components/Icon'
import { Loading } from '../../components/ui'
import { errorMessage, useApp } from '../../state/AppContext'

const spaceCards = [
  { name: '客厅', desc: '会客与氛围主光', img: '/img/pendant-ring.svg' },
  { name: '卧室', desc: '柔光与阅读辅助', img: '/img/ceiling-flush.svg' },
  { name: '餐厅', desc: '餐桌上方的暖光', img: '/img/pendant-linear.svg' },
  { name: '书房', desc: '专注与高显色', img: '/img/table-mushroom.svg' },
]

export const Home = () => {
  const navigate = useNavigate()
  const [keyword, setKeyword] = useState('')
  const [products, setProducts] = useState<ProductCardView[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'recommend' | 'sales' | 'multi'>('recommend')
  const { toast } = useApp()

  useEffect(() => {
    let cancelled = false
    Promise.all([api.searchProducts({ sort: 'recommend' }), api.getCategories()])
      .then(([list, cats]) => {
        if (cancelled) return
        setProducts(list)
        setCategories(cats)
      })
      .catch((err) => toast(errorMessage(err), 'error'))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const shown = useMemo(() => {
    if (tab === 'sales') return [...products].sort((a, b) => b.sales - a.sales)
    if (tab === 'multi') return products.filter((p) => p.merchantCount > 1)
    return products
  }, [products, tab])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    navigate(`/search?kw=${encodeURIComponent(keyword.trim())}`)
  }

  return (
    <div className="page home">
      <section className="hero">
        <div className="hero-glow" aria-hidden="true" />
        <div className="container hero-inner">
          <div className="hero-main">
            <div className="hero-copy">
              <p className="hero-eyebrow">LIGHTING · 2026 COLLECTION</p>
              <h1>
                让光，
                <br />
                长成家的样子
              </h1>
              <p className="hero-sub">按空间、参数或一张参考图，找到合适的灯具，比较不同商家的真实报价。</p>
            </div>

            <form className="hero-search" onSubmit={submit}>
              <Icon name="search" size={18} />
              <input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="搜「吊灯」「3000K」「中古」"
                aria-label="搜索灯具"
              />
              <button type="submit" className="hero-search-btn">
                搜索
              </button>
            </form>

            <button className="hero-camera" onClick={() => navigate('/image-search')}>
              <span className="hero-camera-icon">
                <Icon name="camera" size={18} />
              </span>
              <span>
                <strong>拍一张，找相似的灯</strong>
                <em>按颜色与结构召回 Top 5，只展示在售款</em>
              </span>
              <Icon name="chevronRight" size={18} />
            </button>

            <div className="hero-stats">
              <div>
                <strong>{products.length}</strong>
                <span>在售灯具</span>
              </div>
              <div>
                <strong>{categories.length}</strong>
                <span>灯具品类</span>
              </div>
              <div>
                <strong>{new Set(products.map((p) => p.brand)).size}</strong>
                <span>认证商家</span>
              </div>
              <div>
                <strong>5</strong>
                <span>图搜候选</span>
              </div>
            </div>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="hero-visual-main">
              <img src="/img/pendant-globe.svg" alt="" />
            </div>
            <div className="hero-float-card card-a">
              <span className="badge badge-green">已上架</span>
              <strong>玻璃球吊灯 · 三头错落</strong>
              <em>2 家商家报价 · ¥1,299 起</em>
            </div>
            <div className="hero-float-card card-b">
              <span className="hero-rating">★ 4.8</span>
              <strong>灯语家居</strong>
              <em>资质已通过 · 报价已审核</em>
            </div>
            <button className="hero-visual-cta" onClick={() => navigate('/search')}>
              去看看全部灯具 <Icon name="arrowRight" size={15} />
            </button>
          </div>
        </div>
      </section>

      <section className="section home-cats">
        <div className="section-head">
          <h2>按品类逛</h2>
          <Link to="/search" className="section-more">
            全部 <Icon name="chevronRight" size={14} />
          </Link>
        </div>
        <div className="cat-grid">
          {categories.map((c) => (
            <Link key={c.id} to={`/search?cat=${c.id}`} className="cat-chip">
              <span className="cat-dot" />
              {c.name}
            </Link>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>按空间挑选</h2>
          <span className="section-note">4 个高频场景</span>
        </div>
        <div className="space-scroll">
          {spaceCards.map((s) => (
            <Link key={s.name} to={`/search?space=${encodeURIComponent(s.name)}`} className="space-card">
              <img src={s.img} alt={s.name} loading="lazy" />
              <div className="space-mask" />
              <div className="space-text">
                <strong>{s.name}</strong>
                <span>{s.desc}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>挑一盏灯</h2>
          <div className="segmented">
            <button aria-pressed={tab === 'recommend'} onClick={() => setTab('recommend')}>
              推荐
            </button>
            <button aria-pressed={tab === 'sales'} onClick={() => setTab('sales')}>
              热销
            </button>
            <button aria-pressed={tab === 'multi'} onClick={() => setTab('multi')}>
              多商家
            </button>
          </div>
        </div>

        {loading ? (
          <Loading text="正在取灯" />
        ) : (
          <div className="product-grid">
            {shown.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
        {!loading && tab === 'multi' && shown.length === 0 ? (
          <p className="muted tiny">暂时没有同时有多家商家报价的款式。</p>
        ) : null}
      </section>
    </div>
  )
}
