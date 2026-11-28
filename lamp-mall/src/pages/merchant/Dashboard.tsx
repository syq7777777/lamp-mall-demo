import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import * as api from '../../api'
import { Icon } from '../../components/Icon'
import { Loading, Note, StatusBadge } from '../../components/ui'
import { money, dateTime } from '../../lib/format'
import { errorMessage, useApp } from '../../state/AppContext'
import type { Merchant } from '../../types'

export const MerchantDashboard = () => {
  const { toast } = useApp()
  const [data, setData] = useState<api.MerchantDashboard | null>(null)
  const [merchant, setMerchant] = useState<Merchant | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([api.getMerchantDashboard(), api.getMerchantContext()])
      .then(([dash, ctx]) => {
        setData(dash)
        setMerchant(ctx.merchant)
      })
      .catch((err) => toast(errorMessage(err), 'error'))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (loading || !data) return <Loading text="正在汇总经营数据" />

  const approved = merchant?.status === 'approved'

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <h1>经营概览</h1>
          <p>商品、报价与订单的当前状态，数据实时来自云开发。</p>
        </div>
        <div className="row">
          <Link to="/offers" className="btn btn-ghost">
            <Icon name="tag" size={16} /> 维护报价
          </Link>
          <Link to="/products/new" className="btn btn-primary">
            <Icon name="plus" size={16} /> 新增商品
          </Link>
        </div>
      </header>

      {!approved ? (
        <Note tone="amber" icon="alert">
          商家资质当前为「{merchant ? (merchant.status === 'pending' ? '审核中' : '已驳回') : '未通过'}」，
          依据 BR-01 暂时不能提交商品与报价。
          <Link to="/qualification" className="link" style={{ marginLeft: 6 }}>
            去处理资质
          </Link>
        </Note>
      ) : null}

      <section className="stat-grid">
        <div className="stat-card">
          <span className="stat-label">在售商品</span>
          <strong className="stat-value">{data.onSale}</strong>
          <span className="stat-foot">待审核 {data.pendingReview} 件</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">生效报价</span>
          <strong className="stat-value">{data.offerActive}</strong>
          <span className="stat-foot">待审核 {data.offerPending} 条</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">待处理订单</span>
          <strong className="stat-value">{data.pendingShip}</strong>
          <span className="stat-foot">待支付 {data.pendingPayment} 单 · 已发货 {data.shipped} 单</span>
        </div>
        <div className="stat-card stat-card-dark">
          <span className="stat-label">累计成交额</span>
          <strong className="stat-value">
            <span className="price-symbol">¥</span>
            {money(data.revenue)}
          </strong>
          <span className="stat-foot">不含已取消订单</span>
        </div>
      </section>

      <div className="admin-two-col">
        <section className="panel">
          <div className="panel-title-row">
            <h2 className="panel-title">最近订单</h2>
            <Link to="/orders" className="link tiny">
              查看全部
            </Link>
          </div>
          {data.recentOrders.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>订单号</th>
                    <th>商品</th>
                    <th>状态</th>
                    <th className="num">金额</th>
                    <th>更新时间</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <Link to={`/orders/${order.id}`} className="mono">
                          {order.no}
                        </Link>
                      </td>
                      <td className="ellipsis">{order.items[0].title}</td>
                      <td>
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="num">¥{money(order.amount)}</td>
                      <td className="tiny muted">{dateTime(order.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="muted tiny">还没有订单。</p>
          )}
        </section>

        <section className="panel todo-panel">
          <h2 className="panel-title">待办提醒</h2>
          <ul className="todo-list">
            {data.pendingShip > 0 ? (
              <li>
                <span className="todo-dot amber" />
                <div>
                  <strong>{data.pendingShip} 单待确认或待发货</strong>
                  <p className="tiny muted">确认订单后需上传运单与发货凭证。</p>
                  <Link to="/orders" className="todo-link">
                    去处理 →
                  </Link>
                </div>
              </li>
            ) : null}
            {data.pendingReview > 0 ? (
              <li>
                <span className="todo-dot blue" />
                <div>
                  <strong>{data.pendingReview} 件商品在审核中</strong>
                  <p className="tiny muted">审核通过前不会出现在顾客端。</p>
                  <Link to="/products" className="todo-link">
                    查看商品 →
                  </Link>
                </div>
              </li>
            ) : null}
            {data.offerActive === 0 ? (
              <li>
                <span className="todo-dot red" />
                <div>
                  <strong>还没有生效中的报价</strong>
                  <p className="tiny muted">没有有效报价的商品在顾客端不可购买。</p>
                  <Link to="/offers" className="todo-link">
                    去报价 →
                  </Link>
                </div>
              </li>
            ) : null}
            {data.pendingShip === 0 && data.pendingReview === 0 && data.offerActive > 0 ? (
              <li>
                <span className="todo-dot green" />
                <div>
                  <strong>当前没有需要处理的待办</strong>
                  <p className="tiny muted">已完成的订单会自动归档到「已完成」分组。</p>
                </div>
              </li>
            ) : null}
          </ul>
        </section>
      </div>

      <section className="panel">
        <h2 className="panel-title">规则速览</h2>
        <div className="rule-grid">
          <div>
            <h4>上架条件</h4>
            <p>商品审核通过 + 至少一条生效报价 + 商家资质有效，才会被检索到。</p>
          </div>
          <div>
            <h4>报价约束</h4>
            <p>同一 SKU 同一时刻仅一条生效报价；新报价通过后旧报价自动失效。</p>
          </div>
          <div>
            <h4>订单履约</h4>
            <p>待确认 → 待发货 → 已发货 → 已完成；商家拒绝或发货前取消会释放库存。</p>
          </div>
          <div>
            <h4>成交快照</h4>
            <p>下单时锁定商品、SKU、商家与单价，后续调价不改历史订单。</p>
          </div>
        </div>
      </section>
    </div>
  )
}
