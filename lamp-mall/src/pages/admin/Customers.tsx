import { useEffect, useState } from 'react'
import * as api from '../../api'
import { bootstrapCloud } from '../../api/cloudSync'
import type { CustomerRow, CustomerOrderLookup } from '../../api'
import { Empty, Loading } from '../../components/ui'
import { errorMessage, useApp } from '../../state/AppContext'

export const AdminCustomers = () => {
  const { toast } = useApp()
  const [rows, setRows] = useState<CustomerRow[]>([])
  const [loading, setLoading] = useState(true)
  const [keyword, setKeyword] = useState('')
  const [orderNo, setOrderNo] = useState('')
  const [looking, setLooking] = useState(false)
  const [orderLookup, setOrderLookup] = useState<CustomerOrderLookup | null>(null)

  const load = () => {
    setLoading(true)
    bootstrapCloud()
      .catch(() => false)
      .then(() => api.listCustomers())
      .then(setRows)
      .catch((e) => toast(errorMessage(e), 'error'))
      .finally(() => setLoading(false))
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [])

  const shown = rows.filter((r) => `${r.user.name} ${r.user.phone} ${r.user.username || ''}`.includes(keyword.trim()))

  const lookupOrder = async () => {
    if (!orderNo.trim()) { toast('请输入订单号', 'error'); return }
    setLooking(true)
    try {
      const result = await api.findCustomerByOrderNo(orderNo)
      setOrderLookup(result)
    } catch (e) {
      setOrderLookup(null)
      toast(errorMessage(e), 'error')
    } finally {
      setLooking(false)
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div><h1>客户管理</h1><p>按用户名、姓名或电话搜索客户，查看订单数与地址数；禁用后不能登录。</p></div>
        <div className="row" style={{ gap: 8, alignItems: 'center' }}><input className="input" style={{ maxWidth: 260 }} placeholder="搜索客户" value={keyword} onChange={(e) => setKeyword(e.target.value)} /><button className="btn btn-ghost" onClick={load}>刷新客户</button></div>
      </header>
      <div className="row" style={{ gap: 8, marginBottom: 14 }}>
        <input
          className="input"
          style={{ maxWidth: 300 }}
          placeholder="输入订单号反查客户"
          value={orderNo}
          onChange={(e) => setOrderNo(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') void lookupOrder() }}
        />
        <button className="btn btn-primary btn-sm" disabled={looking} onClick={() => void lookupOrder()}>{looking ? '查询中…' : '反查客户'}</button>
        {orderLookup ? <button className="btn btn-ghost btn-sm" onClick={() => setOrderLookup(null)}>清除结果</button> : null}
      </div>
      {orderLookup ? (
        <div className="panel" style={{ marginBottom: 14 }}>
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div className="tiny muted">订单 {orderLookup.order.no}</div>
              <div style={{ marginTop: 4 }}><strong>{orderLookup.customer.name}</strong> · {orderLookup.customer.phone || '未绑定手机号'}</div>
              <div className="tiny muted" style={{ marginTop: 4 }}>
                用户名：{orderLookup.customer.username || '未设置'} · 订单数：{orderLookup.row.orderCount} · 地址数：{orderLookup.row.addressCount}
              </div>
              <div className="tiny muted" style={{ marginTop: 4 }}>
                收货地址：{orderLookup.order.address ? [orderLookup.order.address.region, orderLookup.order.address.detail].filter(Boolean).join(' ') || '未填写' : '未填写'}
                {orderLookup.order.address?.receiver ? ` · ${orderLookup.order.address.receiver} ${orderLookup.order.address.phone || ''}` : ''}
              </div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => setKeyword(orderLookup.customer.phone || orderLookup.customer.name)}>在列表中定位</button>
          </div>
        </div>
      ) : null}
      {loading ? <Loading text="正在读取客户" /> : shown.length ? (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>客户</th><th>用户名</th><th>电话</th><th className="num">订单数</th><th className="num">地址数</th><th>状态</th><th>操作</th></tr></thead>
          <tbody>{shown.map(({ user, orderCount, addressCount }) => (
            <tr key={user.id}>
              <td><strong>{user.name}</strong></td>
              <td>{user.username || '—'}</td>
              <td>{user.phone || '—'}</td>
              <td className="num">{orderCount}</td>
              <td className="num">{addressCount}</td>
              <td><span className={`badge ${user.status === 'disabled' ? 'badge-amber' : 'badge-green'}`}>{user.status === 'disabled' ? '已禁用' : '正常'}</span></td>
              <td><button className="btn btn-ghost btn-sm" onClick={() => void api.setCustomerDisabled(user.id, user.status !== 'disabled').then(load).catch((e) => toast(errorMessage(e), 'error'))}>{user.status === 'disabled' ? '恢复' : '禁用'}</button></td>
            </tr>
          ))}</tbody>
        </table></div>
      ) : <Empty title="没有客户" text="换个关键词试试。" />}
    </div>
  )
}
