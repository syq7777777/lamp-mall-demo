import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import * as api from '../../api'
import type { Order, OrderStatus } from '../../types'
import { Icon } from '../../components/Icon'
import { Empty, Loading, Note, StatusBadge } from '../../components/ui'
import { dateTime, money, orderStatusMeta } from '../../lib/format'
import { errorMessage, useApp } from '../../state/AppContext'
const tabs: { key: OrderStatus | 'all'; label: string }[] = [
  { key: 'all', label: '全部订单' },
  { key: 'pending_payment', label: '待支付' },
  { key: 'pending_confirm', label: '待确认' },
  { key: 'pending_ship', label: '待发货' },
  { key: 'shipped', label: '已发货' },
  { key: 'completed', label: '已完成' },
  { key: 'cancelled', label: '已取消' },
]

const mediaSrc = (src?: string) => src && src.indexOf('cloud://') === 0 ? `/api/media?fileId=${encodeURIComponent(src)}` : src

export const AdminOrders = () => {
  const { toast } = useApp()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<OrderStatus | 'all'>('all')
  const [keyword, setKeyword] = useState('')
  const [active, setActive] = useState<Order | null>(null)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = () => {
    setLoading(true)
    api
      .listAdminOrders()
      .then(setOrders)
      .catch((err) => toast(errorMessage(err), 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const shown = useMemo(() => {
    const kw = keyword.trim().toLowerCase()
    return orders.filter((o) => {
      if (tab !== 'all' && o.status !== tab) return false
      if (!kw) return true
      return (
        o.no.toLowerCase().includes(kw) ||
        o.customerName.toLowerCase().includes(kw) ||
        (o.customerPhone || '').includes(kw) ||
        (o.note || '').toLowerCase().includes(kw) ||
        o.merchantName.toLowerCase().includes(kw) ||
        (o.timeline || []).some((node) => String(node.text || '').toLowerCase().includes(kw))
      )
    })
  }, [orders, tab, keyword])

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: orders.length }
    orders.forEach((o) => {
      map[o.status] = (map[o.status] ?? 0) + 1
    })
    return map
  }, [orders])

  const cancel = async () => {
    if (!active) return
    if (!cancelReason.trim()) {
      toast('请填写平台介入原因', 'error')
      return
    }
    setBusy(true)
    try {
      const next = await api.adminCancelOrder(active.id, cancelReason)
      toast('订单已由平台取消，库存已释放', 'success')
      setActive(next)
      setCancelling(false)
      setCancelReason('')
      load()
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <h1>订单管理</h1>
          <p>查看全局订单状态，对异常订单做平台介入（取消并释放库存；如需退款按线下流程处理）。</p>
        </div>
        <div className="row">
          <input
            className="input"
            style={{ width: 220 }}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜索订单号 / 客服 / 顾客 / 商家"
          />
          <button className="btn btn-ghost" onClick={load}>
            <Icon name="refresh" size={16} /> 刷新
          </button>
          <Link to="/orders/new" className="btn btn-primary">创建订单</Link>
        </div>
      </header>

      <div className="tabs admin-tabs">
        {tabs.map((t) => (
          <button key={t.key} aria-selected={tab === t.key} onClick={() => setTab(t.key)}>
            {t.label}
            <span className="tab-count">{counts[t.key] ?? 0}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <Loading text="正在读取订单" />
      ) : shown.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>订单号</th>
                <th>顾客</th>
                <th>商家</th>
                <th>商品</th>
                <th className="num">金额</th>
                <th>状态</th>
                <th>下单时间</th>
                <th style={{ width: 110 }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((order) => (
                <tr key={order.id}>
                  <td className="mono">{order.no}</td>
                  <td>{order.customerName}</td>
                  <td className="tiny">{order.merchantName}</td>
                  <td className="ellipsis">{order.items.map((i) => i.title).join('、')}</td>
                  <td className="num">¥{money(order.amount)}</td>
                  <td>
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="tiny muted nowrap">{dateTime(order.createdAt)}</td>
                  <td>
                    <button className="btn btn-quiet btn-sm" onClick={() => setActive(order)}>
                      详情
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty icon="receipt" title="没有匹配的订单" text="调整状态筛选或搜索关键词后再试。" />
      )}

      {active ? (
        <div className="overlay overlay-center" onClick={() => setActive(null)} role="presentation">
          <div className="modal order-admin-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="sheet-head">
              <div>
                <div className="sheet-title">订单 {active.no}</div>
                <p className="tiny muted" style={{ marginTop: 3 }}>
                  {orderStatusMeta[active.status].label} · {active.merchantName} · {dateTime(active.createdAt)}
                </p>
              </div>
              <button className="icon-btn" onClick={() => setActive(null)} aria-label="关闭">
                <Icon name="close" size={20} />
              </button>
            </div>

            <div className="order-admin-grid">
              <div>
                <h4 className="review-subtitle">商品明细（成交快照）</h4>
                <div className="snapshot-list">
                  {(active.items || []).map((item) => (
                    <div key={item.id} className="snapshot-item">
                      <img src={item.image} alt={item.title} />
                      <div className="snapshot-main">
                        <strong>{item.title}</strong>
                        <p className="tiny muted">{item.skuLabel}</p>
                        <p className="tiny muted">商家 {item.merchantName}</p>
                      </div>
                      <div className="snapshot-price">
                        <span className="price">¥{money(item.unitPrice)}</span>
                        <span className="tiny muted">× {item.qty}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <dl className="amount-list">
                  <div>
                    <dt>成交金额</dt>
                    <dd>¥{money(active.amount)}</dd>
                  </div>
                </dl>

                <h4 className="review-subtitle">履约与收货</h4>
                <div className="kv-list" style={{ marginTop: 0, paddingTop: 0, borderTop: 0 }}>
                  <div>
                    <dt>支付方式</dt>
                    <dd>{active.payment ? active.payment.methodLabel : active.source === 'admin' ? '管理端代客建单，无需在线支付' : '未支付'}</dd>
                  </div>
                  <div>
                    <dt>交易号</dt>
                    <dd className="mono">{active.payment?.transactionId ?? '—'}</dd>
                  </div>
                  <div>
                    <dt>收货人</dt>
                    <dd>
                      {active.address?.receiver || '—'} {active.address?.phone || ''} {active.address?.phone ? <a className="link tiny" href={`tel:${active.address.phone}`}>拨打</a> : null}
                    </dd>
                  </div>
                  <div>
                    <dt>收货地址</dt>
                    <dd>{active.address ? ([active.address.region, active.address.detail].filter(Boolean).join(' ') || '未填写') : '未填写'}</dd>
                  </div>
                </div>
                {active.ship ? (
                  <div style={{ marginTop: 12 }}>
                    <p className="tiny muted">物流：{active.ship.carrier} {active.ship.trackingNo}</p>
                    {active.ship.voucher ? (
                      <a href={mediaSrc(active.ship.voucher)} target="_blank" rel="noreferrer">
                        <img src={mediaSrc(active.ship.voucher)} alt="发货凭证" style={{ width: 120, height: 80, objectFit: 'cover', borderRadius: 6 }} />
                      </a>
                    ) : null}
                  </div>
                ) : null}
                {active.procurementReceipt ? (
                  <p className="tiny muted" style={{ marginTop: 8 }}>采购收据：{active.procurementReceipt.startsWith('data:image') || active.procurementReceipt.startsWith('/api/media') ? '已上传' : active.procurementReceipt}</p>
                ) : null}
              </div>

              <div>
                <h4 className="review-subtitle">订单时间线</h4>
                <ol className="timeline">
                  {(active.timeline || []).map((node, index) => (
                    <li key={`${node.at}-${index}`} className={index === (active.timeline || []).length - 1 ? 'current' : ''}>
                      <span className="timeline-dot" />
                      <div>
                        <strong>{node.text}</strong>
                        <p className="tiny muted">
                          {dateTime(node.at)} · {node.operator}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>

                {active.cancelReason ? (
                  <Note tone="gray" icon="info">
                    取消原因：{active.cancelReason}
                  </Note>
                ) : null}

                {['pending_payment', 'pending_confirm', 'pending_ship'].includes(active.status) ? (
                  cancelling ? (
                    <>
                      <div className="field" style={{ marginTop: 12 }}>
                        <label htmlFor="admin-cancel-reason">平台介入原因</label>
                        <textarea
                          id="admin-cancel-reason"
                          className="textarea"
                          value={cancelReason}
                          onChange={(e) => setCancelReason(e.target.value)}
                          placeholder="例如：商家长时间未发货，经核实后由平台取消"
                        />
                      </div>
                      <div className="review-actions">
                        <button className="btn btn-ghost" onClick={() => setCancelling(false)}>
                          返回
                        </button>
                        <button className="btn btn-danger" disabled={busy} onClick={() => void cancel()}>
                          确认取消订单
                        </button>
                      </div>
                    </>
                  ) : (
                    <button className="btn btn-danger btn-block" style={{ marginTop: 12 }} onClick={() => setCancelling(true)}>
                      平台介入取消订单
                    </button>
                  )
                ) : (
                  <Note tone="gray" icon="info">
                    当前状态不支持平台取消；已完成或已取消的订单只能查看。
                  </Note>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
