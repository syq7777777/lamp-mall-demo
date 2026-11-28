import { useEffect, useState } from 'react'
import * as api from '../../api'
import type { QuoteAlertRow } from '../../api'
import { Empty, Loading } from '../../components/ui'
import { money } from '../../lib/format'
import { errorMessage, useApp } from '../../state/AppContext'

export const AdminQuotes = () => {
  const { toast } = useApp()
  const [rows, setRows] = useState<QuoteAlertRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.listQuoteAlerts().then(setRows).catch((e) => toast(errorMessage(e), 'error')).finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="admin-page">
      <header className="admin-head"><div><h1>报价提醒</h1><p>所有商家已报价的 SKU；低于初始价的报价会标记出来。</p></div></header>
      {loading ? <Loading text="正在读取报价" /> : rows.length ? (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>商品</th><th>SKU</th><th>店铺</th><th className="num">初始价</th><th className="num">商家报价</th><th>状态</th><th>备注</th></tr></thead>
          <tbody>{rows.map(({ offer, skuLabel, spu, merchantName, initialPrice }) => (
            <tr key={offer.id}>
              <td><strong>{spu.title}</strong></td>
              <td className="tiny muted">{skuLabel}</td>
              <td>{merchantName}</td>
              <td className="num">{initialPrice ? `¥${money(initialPrice)}` : '—'}</td>
              <td className="num"><strong className={initialPrice && offer.price < initialPrice ? 'text-green' : ''}>¥{money(offer.price)}</strong></td>
              <td><span className={`badge ${offer.status === 'pending' ? 'badge-amber' : 'badge-green'}`}>{offer.status === 'pending' ? '待审核' : '已生效'}</span></td>
              <td className="tiny muted">{offer.reviewNote || '—'}</td>
            </tr>
          ))}</tbody>
        </table></div>
      ) : <Empty title="暂无报价" text="商家报价后会显示在这里。" />}
    </div>
  )
}
