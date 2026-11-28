import { useEffect, useState } from 'react'
import * as api from '../../api'
import type { CustomerRow } from '../../api'
import { Empty, Loading } from '../../components/ui'
import { errorMessage, useApp } from '../../state/AppContext'

export const AdminCustomers = () => {
  const { toast } = useApp()
  const [rows, setRows] = useState<CustomerRow[]>([])
  const [loading, setLoading] = useState(true)
  const [keyword, setKeyword] = useState('')

  const load = () => {
    setLoading(true)
    api.listCustomers().then(setRows).catch((e) => toast(errorMessage(e), 'error')).finally(() => setLoading(false))
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [])

  const shown = rows.filter((r) => `${r.user.name} ${r.user.phone} ${r.user.username || ''}`.includes(keyword.trim()))
  return (
    <div className="admin-page">
      <header className="admin-head">
        <div><h1>客户管理</h1><p>按用户名、姓名或电话搜索客户，查看订单数与地址数；禁用后不能登录。</p></div>
        <input className="input" style={{ maxWidth: 260 }} placeholder="搜索客户" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
      </header>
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
