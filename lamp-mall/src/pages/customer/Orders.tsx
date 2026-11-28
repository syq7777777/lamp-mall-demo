import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import * as api from '../../api'
import type { Order, OrderStatus } from '../../types'
import { Icon } from '../../components/Icon'
import { Empty, Loading, StatusBadge } from '../../components/ui'
import { money, dateTime } from '../../lib/format'
import { errorMessage, useApp } from '../../state/AppContext'

const tabs: { key: OrderStatus | 'all'; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'pending_payment', label: '待支付' },
  { key: 'pending_confirm', label: '待确认' },
  { key: 'pending_ship', label: '待发货' },
  { key: 'shipped', label: '已发货' },
  { key: 'completed', label: '已完成' },
  { key: 'cancelled', label: '已取消' },
]

export const Orders = () => {
  const navigate = useNavigate()
  const { user, toast } = useApp()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<OrderStatus | 'all'>('all')
  const [busy, setBusy] = useState<string | null>(null)

  const load = () => {
    setLoading(true)
    api
      .listMyOrders()
      .then(setOrders)
      .catch((err) => toast(errorMessage(err), 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    if (user) load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: orders.length }
    orders.forEach((o) => {
      map[o.status] = (map[o.status] ?? 0) + 1
    })
    return map
  }, [orders])

  const shown = tab === 'all' ? orders : orders.filter((o) => o.status === tab)

  const cancel = async (order: Order) => {
    setBusy(order.id)
    try {
      await api.cancelOrder(order.id)
      toast('订单已取消，库存已释放', 'success')
      load()
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setBusy(null)
    }
  }

  const confirm = async (order: Order) => {
    setBusy(order.id)
    try {
      await api.confirmReceipt(order.id)
      toast('已确认收货，去评价一下？', 'success')
      load()
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="page orders-page">
      <header className="page-head">
        <h1>我的订单</h1>
        <p>共 {orders.length} 笔 · 含模拟在线支付与履约跟踪</p>
      </header>

      <div className="tabs" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
          >
            {t.label}
            {t.key !== 'all' && counts[t.key] ? <span className="tab-count">{counts[t.key]}</span> : null}
          </button>
        ))}
      </div>

      <div className="page-body">
        {loading ? (
          <Loading text="正在取订单" />
        ) : shown.length ? (
          <div className="order-list">
            {shown.map((order) => (
              <article key={order.id} className="order-card">
                <div className="order-card-head">
                  <span className="order-no">{order.no}</span>
                  <StatusBadge status={order.status} />
                </div>
                <Link to={`/orders/${order.id}`} className="order-card-body">
                  <img src={order.items[0].image} alt={order.items[0].title} />
                  <div>
                    <strong>{order.items[0].title}</strong>
                    <p className="tiny muted">{order.items[0].skuLabel}</p>
                    <p className="tiny muted">
                      {order.items.length > 1 ? `等 ${order.items.length} 件商品 · ` : ''}
                      {dateTime(order.createdAt)}
                    </p>
                  </div>
                  <div className="order-amount">
                    <span className="price">¥{money(order.amount)}</span>
                    <span className="badge badge-gray">{order.merchantName}</span>
                  </div>
                </Link>
                <div className="order-card-actions">
                  {order.status === 'pending_payment' ? (
                    <button className="btn btn-primary btn-sm" onClick={() => navigate(`/pay/${order.id}`)}>
                      去支付 ¥{money(order.amount)}
                    </button>
                  ) : null}
                  <Link to={`/orders/${order.id}`} className="btn btn-ghost btn-sm">
                    订单详情
                  </Link>
                  {order.status === 'pending_payment' || order.status === 'pending_confirm' ? (
                    <button
                      className="btn btn-quiet btn-sm"
                      disabled={busy === order.id}
                      onClick={() => void cancel(order)}
                    >
                      取消订单
                    </button>
                  ) : null}
                  {order.status === 'shipped' ? (
                    <button
                      className="btn btn-primary btn-sm"
                      disabled={busy === order.id}
                      onClick={() => void confirm(order)}
                    >
                      确认收货
                    </button>
                  ) : null}
                  {order.status === 'completed' && order.items.some((i) => !i.reviewed) ? (
                    <button className="btn btn-primary btn-sm" onClick={() => navigate(`/orders/${order.id}`)}>
                      去评价
                    </button>
                  ) : null}
                  {order.status === 'completed' ? (
                    <Link to={`/product/${order.items[0].spuId}`} className="btn btn-quiet btn-sm">
                      再看一眼
                    </Link>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <Empty
            icon="receipt"
            title="这里还没有订单"
            text="先去挑一盏灯，提交订单后可以在这里跟踪商家确认、发货和评价。"
            action={
              <Link to="/" className="btn btn-primary btn-sm" style={{ marginTop: 6 }}>
                <Icon name="lamp" size={15} /> 去逛灯具
              </Link>
            }
          />
        )}
      </div>
    </div>
  )
}
