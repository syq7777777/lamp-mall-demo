import { useEffect, useState, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import * as api from '../../api'
import type { AdminCatalogRow } from '../../api'
import type { Merchant } from '../../types'
import { errorMessage, useApp } from '../../state/AppContext'

type ShippingStatus = 'unshipped' | 'shipped'
type ProcurementStatus = 'unpurchased' | 'purchased'

export const AdminOrderCreate = () => {
  const { toast } = useApp()
  const navigate = useNavigate()
  const [catalog, setCatalog] = useState<AdminCatalogRow[]>([])
  const [merchants, setMerchants] = useState<Merchant[]>([])
  const [customers, setCustomers] = useState<api.CustomerRow[]>([])
  const [form, setForm] = useState({
    merchantId: '',
    spuId: '',
    skuId: '',
    qty: '1',
    price: '',
    photo: '',
    customerId: '',
    serviceName: '',
    note: '',
    shippingStatus: 'unshipped' as ShippingStatus,
    trackingNo: '',
    shippingVoucher: '',
    procurementStatus: 'unpurchased' as ProcurementStatus,
  })
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    Promise.all([api.listAdminCatalog(), api.listAdminMerchants(), api.listCustomers()]).then(([rows, ms, cs]) => {
      setCatalog(rows.filter((r) => !r.spu.recycled))
      setMerchants(ms)
      setCustomers(cs)
    }).catch((e) => toast(errorMessage(e), 'error'))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const spu = catalog.find((r) => r.spu.id === form.spuId)?.spu
  const customer = customers.find((c) => c.user.id === form.customerId)
  const addressText = customer?.defaultAddress
    ? [customer.defaultAddress.region, customer.defaultAddress.detail].filter(Boolean).join(' ')
    : ''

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
    if (!form.merchantId || !form.spuId || !form.skuId) {
      toast('请选择商家、商品和规格', 'error')
      return
    }
    if (!customer) {
      toast('请选择已有客户', 'error')
      return
    }
    if (form.shippingStatus === 'shipped' && (!form.trackingNo.trim() || !form.shippingVoucher)) {
      toast('已发货需要填写快递单号并上传凭证', 'error')
      return
    }
    setBusy(true)
    try {
      const order = await api.adminCreateOrder({
        merchantId: form.merchantId,
        spuId: form.spuId,
        skuId: form.skuId,
        qty: Number(form.qty),
        price: Number(form.price),
        photo: form.photo,
        customerId: customer.user.id,
        customerName: customer.user.name,
        customerPhone: customer.user.phone || '',
        customerAddress: addressText,
        serviceName: form.serviceName,
        note: form.note,
        shippingStatus: form.shippingStatus,
        trackingNo: form.shippingStatus === 'shipped' ? form.trackingNo : '',
        shippingVoucher: form.shippingStatus === 'shipped' ? form.shippingVoucher : '',
        procurementStatus: form.procurementStatus,
      })
      toast(`订单 ${order.no} 已创建，采购记录已生成`, 'success')
      navigate('/orders')
    } catch (e) {
      toast(errorMessage(e), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div><h1>创建订单</h1><p>管理端代客下单；客户只能从已有客户中选择，创建后采购管理自动生成记录。</p></div>
        <button className="btn btn-primary" disabled={busy} onClick={() => void submit()}>创建订单</button>
      </header>
      <div className="panel"><div className="col" style={{ gap: 12 }}>
        <div className="field"><label>商家</label><select className="input" value={form.merchantId} onChange={(e) => setForm({ ...form, merchantId: e.target.value })}><option value="">选择商家</option>{merchants.map((m) => <option key={m.id} value={m.id}>{m.brand} · {m.contactPhone}</option>)}</select></div>
        <div className="field"><label>商品</label><select className="input" value={form.spuId} onChange={(e) => setForm({ ...form, spuId: e.target.value, skuId: '', price: '' })}><option value="">选择商品</option>{catalog.filter((r) => !form.merchantId || r.spu.merchantId === form.merchantId).map((r) => <option key={r.spu.id} value={r.spu.id}>{r.spu.title} · {r.merchantName}</option>)}</select></div>
        <div className="field"><label>规格 SKU</label><select className="input" value={form.skuId} onChange={(e) => setForm({ ...form, skuId: e.target.value })}><option value="">选择规格</option>{(spu?.skus || []).map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></div>
        <div className="row" style={{ gap: 10 }}>
          <div className="field"><label>数量</label><input className="input" type="number" min="1" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} /></div>
          <div className="field"><label>最终价格</label><input className="input" type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
        </div>
        <div className="field">
          <label>客户名称</label>
          <select className="input" value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>
            <option value="">选择客户</option>
            {customers.map((c) => <option key={c.user.id} value={c.user.id}>{c.user.name}（{c.user.phone || '未绑定手机号'}）</option>)}
          </select>
          <p className="tiny muted">
            {customer
              ? (addressText ? `默认收货地址：${addressText}` : '该客户还没有收货地址，订单地址将留空。')
              : '只能选择已注册客户；客户需先在顾客端注册。'}
          </p>
        </div>
        <div className="field"><label>对接客服</label><input className="input" value={form.serviceName} onChange={(e) => setForm({ ...form, serviceName: e.target.value })} /></div>
        <div className="field"><label>订单备注</label><input className="input" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>
        <div className="field"><label>订单照片地址（可选）</label><input className="input" value={form.photo} onChange={(e) => setForm({ ...form, photo: e.target.value })} /></div>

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
