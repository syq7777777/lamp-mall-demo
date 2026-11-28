import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import * as api from '../../api'
import type { ProductDetail as Detail } from '../../api'
import { Icon } from '../../components/Icon'
import { Loading, Note, Stars } from '../../components/ui'
import { money, dateOnly, relativeDay } from '../../lib/format'
import { errorMessage } from '../../state/AppContext'
import type { ProductCardView } from '../../lib/catalog'
import { ProductCard } from '../../components/ProductCard'
import { categories } from '../../data/seed'

const categoryName = (id: string) => categories.find((c) => c.id === id)?.name ?? id

export const ProductDetail = () => {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [detail, setDetail] = useState<Detail | null>(null)
  const [related, setRelated] = useState<ProductCardView[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [skuId, setSkuId] = useState<string | null>(null)
  const [offerId, setOfferId] = useState<string | null>(null)
  const [sheet, setSheet] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    api
      .getProduct(id)
      .then((data) => {
        if (cancelled) return
        setDetail(data)
        const first = data.skus[0]
        setSkuId(first?.sku.id ?? null)
        setOfferId(first?.offers[0]?.offerId ?? null)
      })
      .catch((err) => !cancelled && setError(errorMessage(err)))
      .finally(() => !cancelled && setLoading(false))
    api.getRelated(id).then((list) => !cancelled && setRelated(list)).catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [id])

  const currentSku = useMemo(
    () => detail?.skus.find((s) => s.sku.id === skuId) ?? null,
    [detail, skuId],
  )

  const selectedOffer = useMemo(
    () => currentSku?.offers.find((o) => o.offerId === offerId) ?? currentSku?.offers[0],
    [currentSku, offerId],
  )

  if (loading) {
    return (
      <div className="page detail-page">
        <Loading text="正在打开灯具详情" />
      </div>
    )
  }

  if (error || !detail) {
    return (
      <div className="page detail-page">
        <div className="detail-top">
          <button className="icon-btn" onClick={() => navigate(-1)} aria-label="返回">
            <Icon name="arrowLeft" size={22} />
          </button>
        </div>
        <div className="page-section">
          <Note tone="red" icon="alert">
            {error ?? '商品不存在'}
          </Note>
          <Link to="/search" className="btn btn-ghost btn-block" style={{ marginTop: 12 }}>
            返回列表
          </Link>
        </div>
      </div>
    )
  }

  const { spu, merchant, skus, reviews, rating } = detail

  return (
    <div className="page detail-page">
      <div className="container detail-grid">
        <div className="detail-media">
        <img src={spu.images[0]} alt={spu.title} />
        <div className="detail-media-bar">
          <button className="circle-btn" onClick={() => navigate(-1)} aria-label="返回">
            <Icon name="arrowLeft" size={20} />
          </button>
          <span className="badge badge-dark">{spu.style} · {spu.space}</span>
        </div>
      </div>

      <div className="detail-main">
        <div className="detail-head">
          <span className="detail-brand">{spu.brand}</span>
          <h1>{spu.title}</h1>
          <p className="detail-sub">{spu.subtitle}</p>
          <div className="detail-rate">
            <Stars value={rating} size={14} />
            <span>{rating ? rating.toFixed(1) : '暂无评分'}</span>
            <span className="dot" />
            <span>{reviews.length} 条评价</span>
            <span className="dot" />
            <span>已售 {spu.sales}</span>
          </div>
        </div>

        <div className="detail-price-panel">
          <div>
            <span className="detail-price-label">在售最低</span>
            <span className="detail-price">
              <span className="price-symbol">¥</span>
              <span className="price">{money(currentSku?.minPrice ?? 0)}</span>
              <span className="tiny muted"> 起</span>
            </span>
          </div>
          <div className="detail-price-side">
            <span>{skus.length} 个在售规格</span>
            <span>{new Set(skus.flatMap((s) => s.offers.map((o) => o.merchantId))).size} 家商家报价</span>
          </div>
        </div>

        <div className="detail-cta-inline">
          <div className="detail-cta-price">
            <span className="tiny muted">{currentSku?.sku.label ?? '暂无可售规格'}</span>
            <span className="price">
              <span className="price-symbol">¥</span>
              {money(selectedOffer?.price ?? 0)}
            </span>
          </div>
          <button className="btn btn-primary btn-lg" onClick={() => navigate('/contact')}>
            联系客服咨询
          </button>
        </div>

        {skus.length ? (
          <>
            <section className="detail-block">
              <div className="detail-block-head">
                <h2>选择规格</h2>
                <span className="muted tiny">同一规格比较各商家报价</span>
              </div>
              <div className="sku-list">
                {skus.map((s) => (
                  <button
                    key={s.sku.id}
                    className={`sku-item ${s.sku.id === skuId ? 'active' : ''}`}
                    onClick={() => {
                      setSkuId(s.sku.id)
                      setSheet(true)
                    }}
                  >
                    <div>
                      <strong>{s.sku.label}</strong>
                      <p className="tiny muted">
                        {s.offers.length} 家报价 · 可售 {s.totalStock} 件
                      </p>
                    </div>
                    <span className="sku-price">¥{money(s.minPrice)}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="detail-block">
              <div className="detail-block-head">
                <h2>商家报价</h2>
                <span className="muted tiny">按价格从低到高</span>
              </div>
              <div className="offer-list">
                {currentSku?.offers.map((offer) => (
                  <button
                    key={offer.offerId}
                    className={`offer-row ${offer.offerId === selectedOffer?.offerId ? 'active' : ''}`}
                    onClick={() => setOfferId(offer.offerId)}
                  >
                    <span className="offer-radio" aria-hidden="true" />
                    <div className="offer-main">
                      <strong>{offer.merchantName}</strong>
                      <span className="tiny muted">
                        库存 {offer.stock} 件 · 有效期至 {dateOnly(offer.validTo)}
                      </span>
                    </div>
                    <span className="offer-price">¥{money(offer.price)}</span>
                  </button>
                ))}
                {!currentSku?.offers.length ? <p className="muted tiny">该规格暂无有效报价。</p> : null}
              </div>
              <p className="tiny muted" style={{ marginTop: 10 }}>
                下单后成交价与商品信息会写入订单快照，之后商家调价不影响已成交订单。
              </p>
            </section>
          </>
        ) : (
          <Note tone="amber" icon="alert">
            该商品当前没有「已上架 + 有效报价 + 有库存」的规格，暂不可购买。可以先去
            <Link to="/search" className="link">
              看看其他灯具
            </Link>
            。
          </Note>
        )}

        <section className="detail-block">
          <div className="detail-block-head">
            <h2>参数与规格</h2>
          </div>
          <dl className="spec-grid">
            <div>
              <dt>灯具类型</dt>
              <dd>{categoryName(spu.categoryId)}</dd>
            </div>
            <div>
              <dt>适用空间</dt>
              <dd>{spu.space}</dd>
            </div>
            <div>
              <dt>风格</dt>
              <dd>{spu.style}</dd>
            </div>
            <div>
              <dt>功率</dt>
              <dd>{currentSku?.sku.spec.power ?? '—'}</dd>
            </div>
            <div>
              <dt>色温</dt>
              <dd>{currentSku?.sku.spec.colorTemp ?? '—'}</dd>
            </div>
            <div>
              <dt>尺寸</dt>
              <dd>{currentSku?.sku.spec.size ?? '—'}</dd>
            </div>
            <div>
              <dt>材质</dt>
              <dd>{currentSku?.sku.spec.material ?? '—'}</dd>
            </div>
            <div>
              <dt>商家</dt>
              <dd>{merchant.brand}</dd>
            </div>
          </dl>
        </section>

        <section className="detail-block">
          <div className="detail-block-head">
            <h2>商品说明</h2>
          </div>
          <p className="detail-desc">{spu.description}</p>
          <ul className="feature-list">
            {spu.features.map((f) => (
              <li key={f}>
                <Icon name="check" size={14} /> {f}
              </li>
            ))}
          </ul>
        </section>

        <section className="detail-block">
          <div className="detail-block-head">
            <h2>顾客评价</h2>
            <span className="muted tiny">{reviews.length} 条</span>
          </div>
          {reviews.length ? (
            <ul className="review-list">
              {reviews.map((r) => (
                <li key={r.id}>
                  <div className="review-head">
                    <strong>{r.customerName}</strong>
                    <Stars value={r.rating} size={12} />
                    <span className="tiny muted">{relativeDay(r.createdAt)}</span>
                  </div>
                  <p>{r.content}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted tiny">还没有评价，完成订单后可以来写第一条。</p>
          )}
        </section>

        {related.length ? (
          <section className="detail-block">
            <div className="detail-block-head">
              <h2>相似灯具</h2>
            </div>
            <div className="product-grid">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
      </div>

      <div className="detail-cta">
        <div className="detail-cta-price">
          <span className="tiny muted">{currentSku?.sku.label ?? '暂不可售'}</span>
          <span className="price" style={{ fontSize: 22 }}>
            <span className="price-symbol">¥</span>
            {money(selectedOffer?.price ?? 0)}
          </span>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/contact')}>
          联系客服咨询
        </button>
      </div>

      {sheet && currentSku ? (
        <div className="overlay" onClick={() => setSheet(false)} role="presentation">
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-head">
              <div className="sheet-title">选择规格与报价</div>
              <button className="icon-btn" onClick={() => setSheet(false)} aria-label="关闭">
                <Icon name="close" size={20} />
              </button>
            </div>
            <div className="sku-list">
              {skus.map((s) => (
                <button
                  key={s.sku.id}
                  className={`sku-item ${s.sku.id === skuId ? 'active' : ''}`}
                  onClick={() => setSkuId(s.sku.id)}
                >
                  <div>
                    <strong>{s.sku.label}</strong>
                    <p className="tiny muted">{s.offers.length} 家报价</p>
                  </div>
                  <span className="sku-price">¥{money(s.minPrice)}</span>
                </button>
              ))}
            </div>
            {currentSku ? (
              <>
                <h4 className="sheet-sub">这家商家的报价</h4>
                <div className="offer-list">
                  {currentSku.offers.map((offer) => (
                    <button
                      key={offer.offerId}
                      className={`offer-row ${offer.offerId === selectedOffer?.offerId ? 'active' : ''}`}
                      onClick={() => setOfferId(offer.offerId)}
                    >
                      <span className="offer-radio" aria-hidden="true" />
                      <div className="offer-main">
                        <strong>{offer.merchantName}</strong>
                        <span className="tiny muted">库存 {offer.stock} 件</span>
                      </div>
                      <span className="offer-price">¥{money(offer.price)}</span>
                    </button>
                  ))}
                </div>
              </>
            ) : null}
            <button
              className="btn btn-primary btn-block"
              style={{ marginTop: 18 }}
              disabled={!selectedOffer}
              onClick={() => {
                setSheet(false)
                if (selectedOffer) navigate(`/checkout/${selectedOffer.offerId}`)
              }}
            >
              确认并去下单
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
