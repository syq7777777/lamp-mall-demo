import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import * as api from '../../api'
import type { AdminCatalogRow } from '../../api'
import type { Merchant, Offer } from '../../types'
import { errorMessage, useApp } from '../../state/AppContext'

type ShippingStatus = 'unshipped' | 'shipped'
type ProcurementStatus = 'unpurchased' | 'purchased'
const PENDING_ORDER = 'lumina.pending-admin-order'

export const AdminOrderCreate = () => {
  const { toast } = useApp()
  const navigate = useNavigate()
  const [catalog, setCatalog] = useState<AdminCatalogRow[]>([])
  const [merchants, setMerchants] = useState<Merchant[]>([])
  const [customers, setCustomers] = useState<api.CustomerRow[]>([])
  const [offers, setOffers] = useState<Offer[]>([])
  const [form, setForm] = useState({
    merchantId: '',
    spuId: '',
    skuId: '',
    offerId: '',
    qty: '1',
    price: '',
    customerId: '',
    customerAddressId: '',
    serviceName: '',
    note: '',
    shippingStatus: 'unshipped' as ShippingStatus,
    trackingNo: '',
    shippingVoucher: '',
    procurementStatus: 'unpurchased' as ProcurementStatus,
  })
  const [busy, setBusy] = useState(false)
  const submitting = useRef(false)
  const pendingOrder = useRef({ fingerprint: '', requestId: '' })

  useEffect(() => {
    Promise.all([api.listAdminCatalog(), api.listAdminMerchants(), api.listCustomers(), api.listAdminOrderOffers()]).then(([rows, ms, cs, available]) => {
      setCatalog(rows.filter((r) => r.spu.status === 'on_sale' && !r.spu.recycled))
      setMerchants(ms.filter((merchant) => merchant.status === 'approved' && !merchant.blacklisted && !merchant.deletedAt))
      setCustomers(cs)
      setOffers(available)
    }).catch((e) => toast(errorMessage(e), 'error'))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const spu = catalog.find((r) => r.spu.id === form.spuId)?.spu
  const applicableOffers = offers.filter((offer) =>
    offer.merchantId === form.merchantId && offer.spuId === form.spuId && offer.skuId === form.skuId)
  const selectedOffer = applicableOffers.find((offer) => offer.id === form.offerId) ||
    (applicableOffers.length === 1 ? applicableOffers[0] : undefined)
  const customer = customers.find((c) => c.user.id === form.customerId)
  const customerAddresses = customer?.addresses || []
  const selectedAddress = customerAddresses.find((address) => address.id === form.customerAddressId)

  const pickCustomer = (customerId: string) => {
    const nextCustomer = customers.find((c) => c.user.id === customerId)
    const defaultAddress = nextCustomer?.defaultAddress || nextCustomer?.addresses?.[0]
    setForm((prev) => ({
      ...prev,
      customerId,
      customerAddressId: defaultAddress?.id || '',
    }))
  }

  const onVoucherFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast('发货凭证请上传图片', 'error')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      toast('发货凭证图片不能超过 2MB', 'error')
      return
    }
    const reader = new FileReader()
    reader.onload = () => setForm((prev) => ({ ...prev, shippingVoucher: String(reader.result || '') }))
    reader.onerror = () => toast('凭证读取失败', 'error')
    reader.readAsDataURL(file)
  }

  const submit = async () => {
    if (submitting.current) return
    if (!form.merchantId || !form.spuId || !form.skuId) {
      toast('请选择商家、商品和规格', 'error')
      return
    }
    if (!customer) {
      toast('请选择已有客户', 'error')
      return
    }
    if (!selectedAddress) {
      toast('请选择顾客在顾客端填写的收货地址', 'error')
      return
    }
    if (!selectedOffer) {
      toast('请选择一条有效且有库存的报价', 'error')
      return
    }
    if (form.shippingStatus === 'shipped' && (!form.trackingNo.trim() || !form.shippingVoucher)) {
      toast('已发货需要填写快递单号并上传凭证', 'error')
      return
    }
    submitting.current = true
    setBusy(true)
    try {
      const input: Omit<api.AdminOrderInput, 'requestId'> = {
        merchantId: form.merchantId,
        spuId: form.spuId,
        skuId: form.skuId,
        offerId: selectedOffer.id,
        qty: Number(form.qty),
        price: Number(form.price),
        customerId: customer.user.id,
        customerAddressId: selectedAddress.id,
        customerAddress: [selectedAddress.region, selectedAddress.detail].filter(Boolean).join(' '),
        serviceName: form.serviceName,
        note: form.note,
        shippingStatus: form.shippingStatus,
        trackingNo: form.shippingStatus === 'shipped' ? form.trackingNo : '',
        shippingVoucher: form.shippingStatus === 'shipped' ? form.shippingVoucher : '',
        procurementStatus: form.procurementStatus,
      }
      const raw = JSON.stringify(input)
      const digest = crypto.subtle ? await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw)) : null
      const fingerprint = digest ? [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('') : raw
      const storedId = digest ? sessionStorage.getItem(`${PENDING_ORDER}.${fingerprint}`) : null
      const requestId = storedId || (pendingOrder.current.fingerprint === fingerprint ? pendingOrder.current.requestId :
        [...crypto.getRandomValues(new Uint8Array(16))].map((byte) => byte.toString(16).padStart(2, '0')).join(''))
      pendingOrder.current = { fingerprint, requestId }
      if (digest) sessionStorage.setItem(`${PENDING_ORDER}.${fingerprint}`, requestId)
      const order = await api.adminCreateOrder({ ...input, requestId })
      if (digest) sessionStorage.removeItem(`${PENDING_ORDER}.${fingerprint}`)
      pendingOrder.current = { fingerprint: '', requestId: '' }
      toast(`订单 ${order.no} 已在云端创建，库存已扣减`, 'success')
      navigate('/orders')
    } catch (e) {
      toast(errorMessage(e), 'error')
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div><h1>创建订单</h1><p>管理端代客下单；客户只能从已有客户中选择，创建后采购管理自动生成记录。</p></div>
        <button className="btn btn-primary" disabled={busy} onClick={() => void submit()}>{busy ? '等待云端确认…' : '创建订单'}</button>
      </header>
      <div className="panel"><div className="col" style={{ gap: 12 }}>
        <div className="field"><label>商家</label><select className="input" value={form.merchantId} onChange={(e) => setForm({ ...form, merchantId: e.target.value, spuId: '', skuId: '', offerId: '', price: '' })}><option value="">选择商家</option>{merchants.map((m) => <option key={m.id} value={m.id}>{m.brand} · {m.contactPhone}</option>)}</select></div>
        <div className="field"><label>商品</label><select className="input" disabled={!form.merchantId} value={form.spuId} onChange={(e) => setForm({ ...form, spuId: e.target.value, skuId: '', offerId: '', price: '' })}><option value="">选择商品</option>{catalog.filter((r) => r.spu.merchantId === form.merchantId).map((r) => <option key={r.spu.id} value={r.spu.id}>{r.spu.title} · {r.merchantName}</option>)}</select></div>
        <div className="field"><label>规格 SKU</label><select className="input" value={form.skuId} onChange={(e) => setForm({ ...form, skuId: e.target.value, offerId: '' })}><option value="">选择规格</option>{(spu?.skus || []).map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></div>
        {form.skuId && <div className="field">
          <label>库存来源</label>
          <select className="input" value={selectedOffer?.id || ''} onChange={(e) => setForm({ ...form, offerId: e.target.value })}>
            <option value="">{applicableOffers.length ? '选择有效报价' : '该规格暂无可用报价'}</option>
            {applicableOffers.map((offer) => <option key={offer.id} value={offer.id}>¥{offer.price} · 可用 {offer.stock} {offer.unit === '个' ? '个' : '件'}</option>)}
          </select>
        </div>}
        <div className="row" style={{ gap: 10 }}>
          <div className="field"><label>数量</label><input className="input" type="number" min="1" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} /></div>
          <div className="field"><label>最终成交单价</label><input className="input" type="number" min="0.01" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
        </div>
        <div className="field">
          <label>客户名称</label>
          <select className="input" value={form.customerId} onChange={(e) => pickCustomer(e.target.value)}>
            <option value="">选择客户</option>
            {customers.map((c) => <option key={c.user.id} value={c.user.id}>{c.user.name}（{c.user.phone || '未绑定手机号'}）</option>)}
          </select>
        </div>
        <div className="field">
          <label>收货地址</label>
          {customer ? (
            customerAddresses.length ? (
              <select
                className="input"
                value={form.customerAddressId}
                onChange={(e) => setForm({ ...form, customerAddressId: e.target.value })}
              >
                {customerAddresses.map((address) => (
                  <option key={address.id} value={address.id}>
                    {address.receiver} {address.phone} · {address.region} {address.detail}{address.isDefault ? '（默认）' : ''}
                  </option>
                ))}
              </select>
            ) : (
              <p className="tiny muted">该客户还没有在顾客端填写收货地址，请先让顾客在小程序里新增地址。</p>
            )
          ) : (
            <p className="tiny muted">请先选择客户，再选择该客户在顾客端保存的收货地址。</p>
          )}
        </div>
        <div className="field"><label>对接客服</label><input className="input" value={form.serviceName} onChange={(e) => setForm({ ...form, serviceName: e.target.value })} /></div>
        <div className="field"><label>订单备注</label><input className="input" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>

        <div className="field">
          <label>发货状态</label>
          <select className="input" value={form.shippingStatus} onChange={(e) => setForm({ ...form, shippingStatus: e.target.value as ShippingStatus })}>
            <option value="unshipped">未发货</option>
            <option value="shipped">已发货</option>
          </select>
        </div>
        {form.shippingStatus === 'shipped' ? (
          <>
            <div className="field"><label>快递单号</label><input className="input" value={form.trackingNo} onChange={(e) => setForm({ ...form, trackingNo: e.target.value })} placeholder="输入快递单号" /></div>
            <div className="field">
              <label>发货凭证（照片）</label>
              <input className="input" type="file" accept="image/*" onChange={onVoucherFile} />
              {form.shippingVoucher ? (
                <img src={form.shippingVoucher} alt="发货凭证预览" style={{ marginTop: 8, maxWidth: 220, borderRadius: 8 }} />
              ) : null}
            </div>
          </>
        ) : null}

        <div className="field">
          <label>采购订单状态</label>
          <select className="input" value={form.procurementStatus} onChange={(e) => setForm({ ...form, procurementStatus: e.target.value as ProcurementStatus })}>
            <option value="unpurchased">未采购</option>
            <option value="purchased">已采购</option>
          </select>
        </div>
      </div></div>
    </div>
  )
}
