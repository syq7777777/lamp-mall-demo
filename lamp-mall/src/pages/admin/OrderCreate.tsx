import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as api from '../../api'
import type { AdminCatalogRow } from '../../api'
import type { Merchant } from '../../types'
import { errorMessage, useApp } from '../../state/AppContext'

export const AdminOrderCreate = () => {
  const { toast } = useApp()
  const navigate = useNavigate()
  const [catalog, setCatalog] = useState<AdminCatalogRow[]>([])
  const [merchants, setMerchants] = useState<Merchant[]>([])
  const [customers, setCustomers] = useState<api.CustomerRow[]>([])
  const [form, setForm] = useState({
    merchantId: '', spuId: '', skuId: '', qty: '1', price: '', photo: '',
    customerName: '', customerPhone: '', customerAddress: '', serviceName: '', note: '',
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
  const knownCustomer = customers.find((c) => c.user.phone === form.customerPhone.trim())
  const submit = async () => {
    if (/^1[3-9]\d{9}$/.test(form.customerPhone.trim()) && !knownCustomer) {
      if (!window.confirm('该手机号尚未注册，客户注册并登录后才能看到订单。仍要创建吗？')) return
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
        customerName: form.customerName,
        customerPhone: form.customerPhone,
        customerAddress: form.customerAddress,
        serviceName: form.serviceName,
        note: form.note,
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
      <header className="admin-head"><div><h1>创建订单</h1><p>管理端代客下单；创建后采购管理自动生成未采购记录。</p></div><button className="btn btn-primary" disabled={busy} onClick={() => void submit()}>创建订单</button></header>
      <div className="panel"><div className="col" style={{ gap: 12 }}>
        <div className="field"><label>商家</label><select className="input" value={form.merchantId} onChange={(e) => setForm({ ...form, merchantId: e.target.value })}><option value="">选择商家</option>{merchants.map((m) => <option key={m.id} value={m.id}>{m.brand} · {m.contactPhone}</option>)}</select></div>
        <div className="field"><label>商品</label><select className="input" value={form.spuId} onChange={(e) => setForm({ ...form, spuId: e.target.value, skuId: '', price: '' })}><option value="">选择商品</option>{catalog.filter((r) => !form.merchantId || r.spu.merchantId === form.merchantId).map((r) => <option key={r.spu.id} value={r.spu.id}>{r.spu.title} · {r.merchantName}</option>)}</select></div>
        <div className="field"><label>规格 SKU</label><select className="input" value={form.skuId} onChange={(e) => setForm({ ...form, skuId: e.target.value })}><option value="">选择规格</option>{(spu?.skus || []).map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></div>
        <div className="row" style={{ gap: 10 }}>
          <div className="field"><label>数量</label><input className="input" type="number" min="1" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} /></div>
          <div className="field"><label>最终价格</label><input className="input" type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
        </div>
        <div className="field"><label>客户名称</label><input className="input" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} /></div>
        <div className="field"><label>客户电话</label><input className="input" value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} /><p className="tiny muted">{knownCustomer ? `已匹配客户：${knownCustomer.user.name}（${knownCustomer.orderCount} 笔订单）` : form.customerPhone.trim().length >= 11 ? '该手机号尚未注册，客户需先用同一手机号注册才能看到订单。' : '请输入 11 位手机号'}</p></div>
        <div className="field"><label>客户地址</label><input className="input" value={form.customerAddress} onChange={(e) => setForm({ ...form, customerAddress: e.target.value })} /></div>
        <div className="field"><label>对接客服</label><input className="input" value={form.serviceName} onChange={(e) => setForm({ ...form, serviceName: e.target.value })} /></div>
        <div className="field"><label>订单备注</label><input className="input" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>
        <div className="field"><label>订单照片地址（可选）</label><input className="input" value={form.photo} onChange={(e) => setForm({ ...form, photo: e.target.value })} /></div>
      </div></div>
    </div>
  )
}
