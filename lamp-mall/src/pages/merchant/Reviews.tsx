import { useEffect, useState } from 'react'
import * as api from '../../api'
import type { MerchantReviewRow } from '../../api'
import { Empty, Loading, Stars } from '../../components/ui'
import { dateTime } from '../../lib/format'
import { errorMessage, useApp } from '../../state/AppContext'

export const MerchantReviews = () => {
  const { toast } = useApp()
  const [rows, setRows] = useState<MerchantReviewRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .listMerchantReviews()
      .then(setRows)
      .catch((err) => toast(errorMessage(err), 'error'))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <h1>商品评论</h1>
          <p>只看自己商品的评论；违规评论由平台管理端处理。</p>
        </div>
      </header>
      {loading ? (
        <Loading text="正在读取评论" />
      ) : rows.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>商品</th><th>评分</th><th>内容</th><th>顾客</th><th>时间</th><th>状态</th></tr></thead>
            <tbody>
              {rows.map(({ review, spu }) => (
                <tr key={review.id}>
                  <td><strong>{spu.title}</strong></td>
                  <td><Stars value={review.rating} size={14} /></td>
                  <td>{review.content}</td>
                  <td className="tiny muted">{review.customerName}</td>
                  <td className="tiny muted nowrap">{dateTime(review.createdAt)}</td>
                  <td><span className={`badge ${review.status === 'visible' ? 'badge-green' : 'badge-amber'}`}>{review.status === 'visible' ? '展示中' : '已隐藏'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="还没有评论" text="顾客完成订单后评价会出现在这里。" />
      )}
    </div>
  )
}
