import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import * as api from '../../api'
import type { Address } from '../../types'
import { Icon } from '../../components/Icon'
import { Loading, Note, Sheet } from '../../components/ui'
import { money } from '../../lib/format'
import { errorMessage, useApp } from '../../state/AppContext'

const emptyAddress = { receiver: '', phone: '', region: '', detail: '' }

export const Checkout = () => {
  const { offerId = '' } = useParams()
  const navigate = useNavigate()
  const { user, toast } = useApp()
  const [info, setInfo] = useState<api.CheckoutInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [addressId, setAddressId] = useState<string | null>(null)
  const [qty, setQty] = useState(1)
  const [sheet, setSheet] = useState<'address' | 'new' | null>(null)
  const [form, setForm] = useState(emptyAddress)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [token] = useState(() => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)

  const load = () => {
    setLoading(true)
    setError(null)
    api
      .getCheckoutInfo(offerId)
      .then((data) => {
        setInfo(data)
        const def = data.addresses.find((a) => a.isDefault) ?? data.addresses[0]
        setAddressId((prev) => prev ?? def?.id ?? null)
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offerId])

  const address = useMemo(
    () => info?.addresses.find((a) => a.id === addressId) ?? null,
    [info, addressId],
  )

  const sellable = useMemo(() => {
    if (!info) return false
    const now = Date.now()
    return (
      info.offer.status === 'active' &&
      info.offer.stock > 0 &&
      new Date(info.offer.validFrom).getTime() <= now &&
      new Date(info.offer.validTo).getTime() > now &&
      info.spu.status === 'on_sale'
    )
  }, [info])

  const submit = async () => {
    if (!info || !user) return
    if (!address) {
      toast('请先选择收货地址', 'error')
      setSheet('address')
      return
    }
    setSubmitting(true)
    try {
      const order = await api.createOrder({
        spuId: info.spu.id,
        skuId: info.sku.id,
        offerId: info.offer.id,
        qty,
        addressId: address.id,
        clientToken: token,
      })
      toast('订单已创建，请完成支付', 'success')
      navigate(`/pay/${order.id}`, { replace: true })
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const saveNewAddress = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    try {
      const saved = await api.saveAddress({ ...form, isDefault: !info?.addresses.length })
      setSheet(null)
      setForm(emptyAddress)
      setAddressId(saved.id)
      load()
      toast('地址已保存', 'success')
    } catch (err) {
      setFormError(errorMessage(err))
    }
  }

  if (loading) {
    return (
      <div className="page site-page">
        <div className="container">
          <Loading text="正在核对报价与库存" />
        </div>
      </div>
    )
  }

  if (error || !info) {
    return (
      <div className="page site-page">
        <div className="container narrow">
          <Note tone="red" icon="alert">
            {error ?? '无法加载订单信息'}
          </Note>
          <button className="btn btn-ghost btn-block" style={{ marginTop: 12 }} onClick={() => navigate('/search')}>
            返回选灯
          </button>
        </div>
      </div>
    )
  }

  const total = info.offer.price * qty

  return (
    <div className="page site-page checkout-page">
      <div className="container">
        <header className="page-head">
          <Link to={`/product/${info.spu.id}`} className="back-link">
            <Icon name="arrowLeft" size={16} /> 返回商品
          </Link>
          <h1>确认订单</h1>
          <p>核对商品、报价与收货信息，提交后进入收银台</p>
        </header>

        <div className="checkout-grid">
          <div className="checkout-col">
            <section className="checkout-card">
              <div className="card-title-row">
                <h2>收货地址</h2>
                <button className="btn btn-quiet btn-sm" onClick={() => setSheet('address')}>
                  更换地址
                </button>
              </div>
              {address ? (
                <div className="address-display">
                  <span className="address-icon">
                    <Icon name="pin" size={18} />
                  </span>
                  <div>
                    <strong>
                      {address.receiver} <span className="muted tiny">{address.phone}</span>
                      {address.isDefault ? <span className="badge badge-amber">默认</span> : null}
                    </strong>
                    <p className="tiny muted">
                      {address.region} {address.detail}
                    </p>
                  </div>
                </div>
              ) : (
                <button className="btn btn-ghost" onClick={() => setSheet('new')}>
                  <Icon name="plus" size={15} /> 添加收货地址
                </button>
              )}
            </section>

            <section className="checkout-card">
              <div className="card-title-row">
                <h2>
                  <Icon name="shield" size={15} /> {info.merchant.brand}
                </h2>
                <span className="badge badge-green">资质已通过</span>
              </div>
              <div className="checkout-item">
                <img src={info.spu.images[0]} alt={info.spu.title} />
                <div className="checkout-item-main">
                  <strong>{info.spu.title}</strong>
                  <span className="tiny muted">{info.sku.label}</span>
                  <span className="tiny muted">
                    {info.spu.space} · {info.spu.style}
                  </span>
                  <span className="tiny muted">报价有效期至 {info.offer.validTo.slice(0, 10)}</span>
                </div>
                <div className="checkout-item-price">
                  <span className="price">¥{money(info.offer.price)}</span>
                  <span className="tiny muted">库存 {info.offer.stock}</span>
                </div>
              </div>

              <div className="qty-row">
                <span>购买数量</span>
                <div className="qty-stepper">
                  <button onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="减少">
                    <Icon name="minus" size={16} />
                  </button>
                  <span>{qty}</span>
                  <button
                    onClick={() => setQty((q) => Math.min(info.offer.stock, q + 1))}
                    disabled={qty >= info.offer.stock}
                    aria-label="增加"
                  >
                    <Icon name="plus" size={16} />
                  </button>
                </div>
              </div>
            </section>

            {!sellable ? (
              <Note tone="amber" icon="alert">
                {info.offer.stock <= 0
                  ? '该报价库存不足，请返回选择其他商家报价。'
                  : '该报价已失效或商品已下架，请返回重新选择。'}
              </Note>
            ) : null}

            <Note tone="gray" icon="info">
              提交后将写入商品、SKU、商家与成交价快照并锁定库存，订单进入「待支付」；完成支付（演示）后变为
              「待确认」。15 分钟未支付会自动取消并释放库存。
            </Note>
          </div>

          <aside className="checkout-side">
            <section className="checkout-card summary-card">
              <h2>费用明细</h2>
              <dl className="checkout-summary">
                <div>
                  <dt>商品金额</dt>
                  <dd>¥{money(total)}</dd>
                </div>
                <div>
                  <dt>运费</dt>
                  <dd>免运费（演示）</dd>
                </div>
                <div>
                  <dt>支付方式</dt>
                  <dd>在线支付 · 演示收银台</dd>
                </div>
                <div className="summary-total">
                  <dt>应付总额</dt>
                  <dd>¥{money(total)}</dd>
                </div>
              </dl>
              <button
                className="btn btn-primary btn-lg btn-block"
                disabled={!sellable || submitting}
                onClick={() => void submit()}
              >
                {submitting ? '提交中…' : '提交订单并支付'}
              </button>
              <p className="tiny muted summary-hint">不会真实扣款，支付在下一页完成</p>
            </section>
          </aside>
        </div>
      </div>

      {sheet === 'address' ? (
        <Sheet title="选择收货地址" onClose={() => setSheet(null)}>
          <div className="address-list">
            {info.addresses.map((a: Address) => (
              <button
                key={a.id}
                className={`address-row ${a.id === addressId ? 'active' : ''}`}
                onClick={() => {
                  setAddressId(a.id)
                  setSheet(null)
                }}
              >
                <div>
                  <strong>
                    {a.receiver} <span className="muted tiny">{a.phone}</span>
                  </strong>
                  <p className="tiny muted">
                    {a.region} {a.detail}
                  </p>
                </div>
                {a.isDefault ? <span className="badge badge-amber">默认</span> : null}
              </button>
            ))}
            {!info.addresses.length ? <p className="muted tiny">还没有收货地址。</p> : null}
          </div>
          <button className="btn btn-ghost btn-block" style={{ marginTop: 14 }} onClick={() => setSheet('new')}>
            <Icon name="plus" size={16} /> 新增收货地址
          </button>
        </Sheet>
      ) : null}

      {sheet === 'new' ? (
        <Sheet title="新增收货地址" onClose={() => setSheet('address')}>
          <form className="col" onSubmit={saveNewAddress}>
            <div className="field">
              <label htmlFor="receiver">收货人</label>
              <input
                id="receiver"
                className="input"
                value={form.receiver}
                onChange={(e) => setForm({ ...form, receiver: e.target.value })}
                placeholder="请输入收货人姓名"
              />
            </div>
            <div className="field">
              <label htmlFor="phone">手机号</label>
              <input
                id="phone"
                className="input"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="11 位手机号"
                inputMode="tel"
              />
            </div>
            <div className="field">
              <label htmlFor="region">所在地区</label>
              <input
                id="region"
                className="input"
                value={form.region}
                onChange={(e) => setForm({ ...form, region: e.target.value })}
                placeholder="省 / 市 / 区"
              />
            </div>
            <div className="field">
              <label htmlFor="detail">详细地址</label>
              <textarea
                id="detail"
                className="textarea"
                value={form.detail}
                onChange={(e) => setForm({ ...form, detail: e.target.value })}
                placeholder="街道、门牌号、楼层房间号"
              />
            </div>
            {formError ? <div className="field-error">{formError}</div> : null}
            <button className="btn btn-primary btn-block" type="submit">
              保存地址
            </button>
          </form>
        </Sheet>
      ) : null}
    </div>
  )
}
