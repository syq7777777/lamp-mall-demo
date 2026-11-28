import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import * as api from '../../api'
import type { Category } from '../../types'
import type { ProductCardView } from '../../lib/catalog'
import { ProductCard } from '../../components/ProductCard'
import { Icon } from '../../components/Icon'
import { Empty, Loading, Sheet } from '../../components/ui'
import { colorTemps, powers, spaces, styles } from '../../data/seed'
import { errorMessage, useApp } from '../../state/AppContext'

type FilterKey = 'cat' | 'space' | 'style' | 'ct' | 'power' | 'min' | 'max'

const sortOptions: { key: api.SortKey; label: string }[] = [
  { key: 'recommend', label: '综合推荐' },
  { key: 'sales', label: '销量优先' },
  { key: 'priceAsc', label: '价格从低到高' },
  { key: 'priceDesc', label: '价格从高到低' },
]

export const Search = () => {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const { toast } = useApp()
  const [categories, setCategories] = useState<Category[]>([])
  const [items, setItems] = useState<ProductCardView[]>([])
  const [loading, setLoading] = useState(true)
  const [sheet, setSheet] = useState(false)
  const [keyword, setKeyword] = useState(params.get('kw') ?? '')

  const query = useMemo<api.SearchQuery>(
    () => ({
      keyword: params.get('kw') ?? undefined,
      categoryId: params.get('cat') ?? undefined,
      space: params.get('space') ?? undefined,
      style: params.get('style') ?? undefined,
      colorTemp: params.get('ct') ?? undefined,
      power: params.get('power') ?? undefined,
      priceMin: params.get('min') ? Number(params.get('min')) : undefined,
      priceMax: params.get('max') ? Number(params.get('max')) : undefined,
      sort: (params.get('sort') as api.SortKey) ?? 'recommend',
    }),
    [params],
  )

  useEffect(() => {
    api.getCategories().then(setCategories).catch(() => undefined)
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    api
      .searchProducts(query)
      .then((list) => !cancelled && setItems(list))
      .catch((err) => toast(errorMessage(err), 'error'))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  const update = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([k, v]) => {
      if (v) next.set(k, v)
      else next.delete(k)
    })
    setParams(next, { replace: true })
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    update({ kw: keyword.trim() || undefined })
  }

  const activeFilters = (['cat', 'space', 'style', 'ct', 'power', 'min', 'max'] as FilterKey[]).filter(
    (k) => params.get(k),
  )
  const catName = (id: string) => categories.find((c) => c.id === id)?.name ?? id

  const chips: { key: FilterKey; label: string; value: string }[] = []
  if (query.categoryId) chips.push({ key: 'cat', label: '品类', value: catName(query.categoryId) })
  if (query.space) chips.push({ key: 'space', label: '空间', value: query.space })
  if (query.style) chips.push({ key: 'style', label: '风格', value: query.style })
  if (query.colorTemp) chips.push({ key: 'ct', label: '色温', value: query.colorTemp })
  if (query.power) chips.push({ key: 'power', label: '功率', value: query.power })
  if (query.priceMin || query.priceMax)
    chips.push({
      key: 'min',
      label: '价格',
      value: `¥${query.priceMin ?? 0} – ${query.priceMax ? `¥${query.priceMax}` : '不限'}`,
    })

  return (
    <div className="page search-page">
      <header className="search-head">
        <div className="container search-head-inner">
          <div className="search-head-row">
          <button className="icon-btn" onClick={() => navigate(-1)} aria-label="返回">
            <Icon name="arrowLeft" size={22} />
          </button>
          <form className="search-inline" onSubmit={submit}>
            <Icon name="search" size={17} />
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="关键词 / 品类 / 参数"
              aria-label="搜索关键词"
            />
            {keyword ? (
              <button type="button" onClick={() => setKeyword('')} aria-label="清空">
                <Icon name="close" size={15} />
              </button>
            ) : null}
          </form>
          <button
            className={`icon-btn filter-btn ${activeFilters.length ? 'has-filter' : ''}`}
            onClick={() => setSheet(true)}
            aria-label="筛选"
          >
            <Icon name="sliders" size={21} />
          </button>
        </div>

        <div className="sort-row">
          <span className="muted tiny">{loading ? '检索中…' : `共 ${items.length} 款可售灯具`}</span>
          <div className="sort-tabs">
            {sortOptions.map((s) => (
              <button
                key={s.key}
                aria-pressed={(params.get('sort') ?? 'recommend') === s.key}
                onClick={() => update({ sort: s.key === 'recommend' ? undefined : s.key })}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {chips.length ? (
          <div className="chip-row">
            {chips.map((c) => (
              <button
                key={c.key}
                className="chip active"
                onClick={() =>
                  update(c.key === 'min' ? { min: undefined, max: undefined } : { [c.key]: undefined })
                }
              >
                {c.label}：{c.value}
                <Icon name="close" size={12} />
              </button>
            ))}
            <button className="chip" onClick={() => setParams({}, { replace: true })}>
              清空筛选
            </button>
          </div>
        ) : null}

        <div className="search-quick">
          <span className="search-quick-label">品类</span>
          <button
            className={`chip ${!query.categoryId ? 'active' : ''}`}
            onClick={() => update({ cat: undefined })}
          >
            全部
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              className={`chip ${query.categoryId === c.id ? 'active' : ''}`}
              onClick={() => update({ cat: query.categoryId === c.id ? undefined : c.id })}
            >
              {c.name}
            </button>
          ))}
          <span className="search-quick-label">空间</span>
          {spaces.map((s) => (
            <button
              key={s}
              className={`chip ${query.space === s ? 'active' : ''}`}
              onClick={() => update({ space: query.space === s ? undefined : s })}
            >
              {s}
            </button>
          ))}
        </div>
        </div>
      </header>

      <main className="page-body">
        <div className="container">
          {loading ? (
            <Loading text="正在筛选" />
          ) : items.length ? (
            <div className="product-grid">
              {items.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <Empty
              icon="search"
              title="没有匹配的灯具"
              text="试试减少筛选条件，或者换一个关键词；也可以直接上传图片，让系统帮你找相似款。"
              action={
                <div className="row" style={{ marginTop: 6 }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => setParams({}, { replace: true })}>
                    清空条件
                </button>
                <Link to="/image-search" className="btn btn-primary btn-sm">
                  <Icon name="camera" size={15} /> 以图搜图
                </Link>
              </div>
            }
              />
            )}
        </div>
      </main>

      {sheet ? (
        <Sheet
          title="筛选灯具"
          onClose={() => setSheet(false)}
          footer={
            <div className="row">
              <button
                className="btn btn-ghost btn-block"
                onClick={() => {
                  setParams(query.keyword ? { kw: query.keyword } : {}, { replace: true })
                  setSheet(false)
                }}
              >
                重置
              </button>
              <button className="btn btn-primary btn-block" onClick={() => setSheet(false)}>
                查看 {items.length} 个结果
              </button>
            </div>
          }
        >
          <div className="filter-group">
            <h4>品类</h4>
            <div className="chip-row">
              {categories.map((c) => (
                <button
                  key={c.id}
                  className={`chip ${query.categoryId === c.id ? 'active' : ''}`}
                  onClick={() => update({ cat: query.categoryId === c.id ? undefined : c.id })}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <h4>适用空间</h4>
            <div className="chip-row">
              {spaces.map((s) => (
                <button
                  key={s}
                  className={`chip ${query.space === s ? 'active' : ''}`}
                  onClick={() => update({ space: query.space === s ? undefined : s })}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <h4>风格</h4>
            <div className="chip-row">
              {styles.map((s) => (
                <button
                  key={s}
                  className={`chip ${query.style === s ? 'active' : ''}`}
                  onClick={() => update({ style: query.style === s ? undefined : s })}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <h4>色温</h4>
            <div className="chip-row">
              {colorTemps.map((c) => (
                <button
                  key={c}
                  className={`chip ${query.colorTemp === c ? 'active' : ''}`}
                  onClick={() => update({ ct: query.colorTemp === c ? undefined : c })}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <h4>功率</h4>
            <div className="chip-row">
              {powers.map((p) => (
                <button
                  key={p}
                  className={`chip ${query.power === p ? 'active' : ''}`}
                  onClick={() => update({ power: query.power === p ? undefined : p })}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <h4>价格区间（元）</h4>
            <div className="row">
              <input
                className="input"
                type="number"
                inputMode="numeric"
                placeholder="最低"
                value={params.get('min') ?? ''}
                onChange={(e) => update({ min: e.target.value || undefined })}
              />
              <span className="muted">–</span>
              <input
                className="input"
                type="number"
                inputMode="numeric"
                placeholder="最高"
                value={params.get('max') ?? ''}
                onChange={(e) => update({ max: e.target.value || undefined })}
              />
            </div>
          </div>
        </Sheet>
      ) : null}
    </div>
  )
}
