import { useEffect, useState, type ChangeEvent } from 'react'
import * as api from '../../api'
import type { ProcurementRow } from '../../api'
import { Empty, Loading, Modal } from '../../components/ui'
import { dateTime, money } from '../../lib/format'
import { errorMessage, useApp } from '../../state/AppContext'
import { fileToDataUrl } from '../../lib/imageUpload'

const mediaSrc = (src?: string) => src && src.indexOf('cloud://') === 0 ? `/api/media?fileId=${encodeURIComponent(src)}` : src

export const AdminProcurement = () => {
  const { toast } = useApp()
  const [rows, setRows] = useState<ProcurementRow[]>([])
  const [loading, setLoading] = useState(true)
  const [purchaseTarget, setPurchaseTarget] = useState<ProcurementRow | null>(null)
  const [purchaseReceipt, setPurchaseReceipt] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'unpurchased' | 'purchased'>('all')

  const load = () => {
    setLoading(true)
    api.listProcurements().then(setRows).catch((e) => toast(errorMessage(e), 'error')).finally(() => setLoading(false))
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [])

  const purchase = (row: ProcurementRow) => {
    setPurchaseTarget(row)
    setPurchaseReceipt(row.order.procurementReceipt || '')
  }

  const confirmPurchase = async () => {
    if (!purchaseTarget || !purchaseReceipt.trim()) return
    try {
      await api.markProcurementPurchased(purchaseTarget.order.id, purchaseReceipt)
      toast('采购状态已更新', 'success')
      setPurchaseTarget(null)
      setPurchaseReceipt('')
      load()
    } catch (e) {
      toast(errorMessage(e), 'error')
    }
  }

  const uploadReceipt = async (event: ChangeEvent<HTMLInputElement>, row: ProcurementRow) => {
    const file = event.target.files && event.target.files[0]
    if (!file) return
    try {
      const dataUrl = await fileToDataUrl(file)
      let receipt = dataUrl
      try {
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ dataUrl }),
        })
        const body = await res.json().catch(() => ({}))
        if (res.ok && body.data && body.data.fileID) {
          receipt = `/api/media?fileId=${encodeURIComponent(body.data.fileID)}`
        }
      } catch {
        // 后端上传失败时保留 data URL 兜底
      }
      await api.markProcurementPurchased(row.order.id, receipt)
      toast('收据已上传，采购已完成', 'success')
      load()
    } catch (e) {
      toast(errorMessage(e), 'error')
    } finally {
      event.target.value = ''
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-head"><div><h1>采购管理</h1><p>管理端创建订单后自动生成采购记录；上传收据后标记已采购。</p></div></header>
      {loading ? <Loading text="正在读取采购单" /> : (statusFilter === 'all' ? rows : rows.filter((r) => r.order.procurementStatus === statusFilter)).length ? (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>订单号</th><th>商家</th><th>商品/规格</th><th className="num">数量</th><th className="num">金额</th><th>客户</th><th>
            <select
              aria-label="按采购状态筛选"
              className="input"
              style={{ width: 110, padding: '3px 6px', fontSize: 12 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            >
              <option value="all">全部状态</option>
              <option value="unpurchased">未采购</option>
              <option value="purchased">已采购</option>
            </select>
          </th><th>收据</th><th>操作</th></tr></thead>
          <tbody>{(statusFilter === 'all' ? rows : rows.filter((r) => r.order.procurementStatus === statusFilter)).map(({ order, merchant }) => (
            <tr key={order.id}>
              <td className="tiny muted">{order.no}</td>
              <td>{merchant?.brand || order.merchantName}<div className="tiny muted">{merchant?.contactPhone}</div></td>
              <td>{order.items[0]?.title}<div className="tiny muted">{order.items[0]?.skuLabel}</div></td>
              <td className="num">{order.items[0]?.qty}</td>
              <td className="num">¥{money(order.amount)}</td>
              <td>{order.customerName}<div className="tiny muted">{order.customerPhone} {order.customerPhone ? <a className="link tiny" href={`tel:${order.customerPhone}`}>拨打</a> : null}</div><div className="tiny muted">{[order.address.region, order.address.detail].filter(Boolean).join(' ') || '未填写'}</div></td>
              <td><span className={`badge ${order.procurementStatus === 'purchased' ? 'badge-green' : 'badge-amber'}`}>{order.procurementStatus === 'purchased' ? '已采购' : '未采购'}</span></td>
              <td className="tiny muted">{order.procurementReceipt ? (
                order.procurementReceipt.startsWith('data:image') || order.procurementReceipt.startsWith('/api/media') || order.procurementReceipt.startsWith('cloud://') ? (
                  <a href={mediaSrc(order.procurementReceipt)} target="_blank" rel="noreferrer">
                    <img src={mediaSrc(order.procurementReceipt)} alt="采购收据" style={{ width: 64, height: 48, objectFit: 'cover', borderRadius: 6 }} />
                  </a>
                ) : (
                  order.procurementReceipt
                )
              ) : '—'}</td>
              <td>{order.procurementStatus !== 'purchased' ? (
                <div className="row-actions">
                  <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
                    上传收据
                    <input type="file" accept="image/*" hidden onChange={(e) => void uploadReceipt(e, { order, merchant, addressCount: 0 })} />
                  </label>
                  <button className="btn btn-quiet btn-sm" onClick={() => void purchase({ order, merchant, addressCount: 0 })}>填编号</button>
                </div>
              ) : <span className="tiny muted">{dateTime(order.updatedAt)}</span>}</td>
            </tr>
          ))}</tbody>
        </table></div>
      ) : <Empty title="暂无采购单" text="在订单管理创建管理端订单后自动生成。" />}
      {purchaseTarget ? (
        <Modal
          title={`填写采购收据 · ${purchaseTarget.order.no}`}
          onClose={() => setPurchaseTarget(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setPurchaseTarget(null)}>取消</button>
              <button className="btn btn-primary" onClick={() => void confirmPurchase()}>保存采购</button>
            </>
          }
        >
          <div className="field">
            <label htmlFor="procurement-receipt">收据单图片地址或编号</label>
            <input
              id="procurement-receipt"
              className="input"
              value={purchaseReceipt}
              onChange={(e) => setPurchaseReceipt(e.target.value)}
              placeholder="例如：/api/media?fileId=... 或线下收据编号"
            />
          </div>
          <p className="tiny muted">上传图片会自动填入媒体地址；也可以只填线下编号。</p>
        </Modal>
      ) : null}

    </div>
  )
}
