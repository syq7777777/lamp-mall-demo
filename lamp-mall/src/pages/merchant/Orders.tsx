import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import * as api from '../../api'
import type { Order, OrderStatus } from '../../types'
import { Empty, Loading, StatusBadge } from '../../components/ui'
import { money, dateTime } from '../../lib/format'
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

export const MerchantOrders = () => {
  const { toast } = useApp()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<OrderStatus | 'all'>('all')

  useEffect(() => {
    api
      .listMerchantOrders()
      .then(setOrders)
      .catch((err) => toast(errorMessage(err), 'error'))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: orders.length }
    orders.forEach((o) => {
      map[o.status] = (map[o.status] ?? 0) + 1
    })
    return map
  }, [orders])

  const shown = tab === 'all' ? orders : orders.filter((o) => o.status === tab)

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <h1>订单履约</h1>
          <p>只显示本商家的订单；确认、拒绝与发货都会写入时间线与审计信息。</p>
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
        <Loading text="正在取订单" />
      ) : shown.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>订单号</th>
                <th>顾客</th>
                <th>商品</th>
                <th className="num">金额</th>
                <th>状态</th>
                <th>更新时间</th>
                <th style={{ width: 110 }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((order) => (
                <tr key={order.id}>
                  <td>
                    <Link to={`/orders/${order.id}`} className="mono">
                      {order.no}
                    </Link>
                  </td>
                  <td>{order.customerName}</td>
                  <td className="ellipsis">{order.items.map((i) => i.title).join('、')}</td>
                  <td className="num">¥{money(order.amount)}</td>
                  <td>
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="tiny muted">{dateTime(order.updatedAt)}</td>
                  <td>
                    <Link to={`/orders/${order.id}`} className="btn btn-ghost btn-sm">
                      处理
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty icon="receipt" title="当前分组没有订单" text="顾客下单后会出现在这里。" />
      )}
    </div>
  )
}
