import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import * as api from '../../api'
import type { Order, OrderItem } from '../../types'
import { Icon } from '../../components/Icon'
import { Loading, Note, Sheet, StatusBadge, Stars } from '../../components/ui'
import { dateTime, money, orderStatusMeta } from '../../lib/format'
import { errorMessage, useApp } from '../../state/AppContext'

export const OrderDetail = () => {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { toast } = useApp()
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [reviewItem, setReviewItem] = useState<OrderItem | null>(null)
  const [rating, setRating] = useState(5)
  const [content, setContent] = useState('')
  const [reviewError, setReviewError] = useState<string | null>(null)

  const load = () => {
    api
      .getOrder(id)
      .then(setOrder)
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    setLoading(true)
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const act = async (fn: (orderId: string) => Promise<Order>, successText: string) => {
    setBusy(true)
    try {
      const next = await fn(id)
      setOrder(next)
      toast(successText, 'success')
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  const submitReview = async () => {
    if (!order || !reviewItem) return
    setReviewError(null)
    try {
      await api.submitReview({
        orderId: order.id,
        orderItemId: reviewItem.id,
        rating,
        content,
      })
      toast('评价已提交', 'success')
      setReviewItem(null)
      setContent('')
      setRating(5)
      load()
    } catch (err) {
      setReviewError(errorMessage(err))
    }
  }

  if (loading) {
    return (
      <div className="page">
        <Loading text="正在取订单详情" />
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="page page-body">
        <Note tone="red" icon="alert">
          {error ?? '订单不存在'}
        </Note>
        <Link to="/orders" className="btn btn-ghost btn-block" style={{ marginTop: 12 }}>
          返回订单列表
        </Link>
      </div>
    )
  }

  const meta = orderStatusMeta[order.status]
  const canReview = order.status === 'completed'

  return (
    <div className="page order-detail">
      <header className="topbar">
        <div className="topbar-left">
          <button className="icon-btn" onClick={() => navigate('/orders')} aria-label="返回订单列表">
            <Icon name="arrowLeft" size={22} />
          </button>
        </div>
        <div className="topbar-title">订单详情</div>
        <div className="topbar-right" />
      </header>

      <div className="page-body">
        <section className={`status-hero status-${meta.tone}`}>
          <div className="status-hero-top">
            <StatusBadge status={order.status} />
            <span className="tiny">{dateTime(order.updatedAt)}</span>
          </div>
          <h1>{meta.label}</h1>
          <p>{meta.hint}</p>
          <div className="status-hero-no">
            <span>订单号 {order.no}</span>
            <span>{order.merchantName}</span>
          </div>
        </section>

        <section className="panel">
          <h2 className="panel-title">订单进度</h2>
          <ol className="timeline">
            {order.timeline.map((node, index) => (
              <li key={`${node.at}-${index}`} className={index === order.timeline.length - 1 ? 'current' : ''}>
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
        </section>

        {order.ship ? (
          <section className="panel">
            <h2 className="panel-title">
              <Icon name="truck" size={16} /> 发货信息
            </h2>
            <div className="ship-box">
              <div>
                <span className="tiny muted">物流公司</span>
                <strong>{order.ship.carrier}</strong>
              </div>
              <div>
                <span className="tiny muted">运单号</span>
                <strong>{order.ship.trackingNo}</strong>
              </div>
              <div>
                <span className="tiny muted">发货凭证</span>
                <strong>{order.ship.voucher}</strong>
              </div>
              <div>
                <span className="tiny muted">发货时间</span>
                <strong>{dateTime(order.ship.shippedAt)}</strong>
              </div>
            </div>
          </section>
        ) : null}

        <section className="panel">
          <h2 className="panel-title">商品快照</h2>
          <div className="snapshot-list">
            {order.items.map((item) => (
              <div key={item.id} className="snapshot-item">
                <img src={item.image} alt={item.title} />
                <div className="snapshot-main">
                  <Link to={`/product/${item.spuId}`} className="snapshot-title">
                    {item.title}
                  </Link>
                  <p className="tiny muted">{item.skuLabel}</p>
                  <p className="tiny muted">商家 {item.merchantName}</p>
                  {canReview ? (
                    item.reviewed ? (
                      <span className="badge badge-gray">已评价</span>
                    ) : (
                      <button className="btn btn-ghost btn-sm" onClick={() => setReviewItem(item)}>
                        评价商品
                      </button>
                    )
                  ) : null}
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
              <dt>商品金额</dt>
              <dd>¥{money(order.amount)}</dd>
            </div>
            <div>
              <dt>运费</dt>
              <dd>¥0（演示）</dd>
            </div>
            <div className="amount-total">
              <dt>成交金额</dt>
              <dd>¥{money(order.amount)}</dd>
            </div>
          </dl>
          <p className="tiny muted">订单金额为提交时锁定的快照，商家后续调价不影响本单。</p>
        </section>

        <section className="panel">
          <h2 className="panel-title">
            <Icon name="coins" size={16} /> 支付信息
          </h2>
          {order.payment ? (
            <div className="ship-box">
              <div>
                <span className="tiny muted">支付方式</span>
                <strong>{order.payment.methodLabel}</strong>
              </div>
              <div>
                <span className="tiny muted">支付金额</span>
                <strong>¥{money(order.payment.amount)}</strong>
              </div>
              <div>
                <span className="tiny muted">交易号</span>
                <strong className="mono">{order.payment.transactionId}</strong>
              </div>
              <div>
                <span className="tiny muted">支付时间</span>
                <strong>{dateTime(order.payment.paidAt)}</strong>
              </div>
              <div className="pay-sandbox-note">
                <span className="badge badge-amber">模拟支付</span>
                <span className="tiny muted">演示环境不产生真实资金流</span>
              </div>
            </div>
          ) : order.status === 'pending_payment' ? (
            <div className="addr-box">
              <strong>尚未支付</strong>
              <p className="tiny muted">
                请在 {order.payDeadline ? dateTime(order.payDeadline) : '15 分钟内'}前完成支付，超时订单会自动取消并释放库存。
              </p>
            </div>
          ) : (
            <p className="muted tiny">该订单没有支付记录（下单后被取消）。</p>
          )}
        </section>

        <section className="panel">
          <h2 className="panel-title">收货信息</h2>
          <div className="addr-box">
            <strong>
              {order.address.receiver} <span className="muted tiny">{order.address.phone}</span>
            </strong>
            <p className="tiny muted">
              {order.address.region} {order.address.detail}
            </p>
          </div>
        </section>

        {order.cancelReason ? (
          <Note tone="gray" icon="info">
            取消原因：{order.cancelReason}
          </Note>
        ) : null}

        <Note tone="gray" icon="shield">
          订单与文件按角色隔离：商家只能看到本商家的订单，顾客只能看到自己的订单。成交快照不可被商品或报价变更覆盖。
        </Note>
      </div>

      {['pending_payment', 'pending_confirm', 'shipped'].includes(order.status) ? (
        <div className="sticky-actions">
          {order.status === 'pending_payment' ? (
            <>
              <button
                className="btn btn-ghost btn-block"
                disabled={busy}
                onClick={() => void act((oid) => api.cancelOrder(oid), '订单已取消，库存已释放')}
              >
                取消订单
              </button>
              <button className="btn btn-primary btn-block" onClick={() => navigate(`/pay/${order.id}`)}>
                立即支付 ¥{money(order.amount)}
              </button>
            </>
          ) : null}
          {order.status === 'pending_confirm' ? (
            <button
              className="btn btn-ghost btn-block"
              disabled={busy}
              onClick={() => void act((oid) => api.cancelOrder(oid), '订单已取消，库存已释放')}
            >
              取消订单
            </button>
          ) : null}
          {order.status === 'shipped' ? (
            <button
              className="btn btn-primary btn-block"
              disabled={busy}
              onClick={() => void act(api.confirmReceipt, '已确认收货')}
            >
              确认收货
            </button>
          ) : null}
        </div>
      ) : null}

      {reviewItem ? (
        <Sheet
          title="评价商品"
          onClose={() => setReviewItem(null)}
          footer={
            <button className="btn btn-primary btn-block" onClick={() => void submitReview()}>
              提交评价
            </button>
          }
        >
          <div className="row" style={{ marginBottom: 14 }}>
            <img src={reviewItem.image} alt={reviewItem.title} style={{ width: 56, height: 56, borderRadius: 12 }} />
            <div>
              <strong>{reviewItem.title}</strong>
              <p className="tiny muted">{reviewItem.skuLabel}</p>
            </div>
          </div>
          <div className="field">
            <label>整体评分</label>
            <Stars value={rating} size={26} onChange={setRating} />
          </div>
          <div className="field" style={{ marginTop: 14 }}>
            <label htmlFor="review-content">评价内容</label>
            <textarea
              id="review-content"
              className="textarea"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="说说亮度、色温和做工的实际感受（至少 5 个字）"
            />
          </div>
          {reviewError ? <div className="field-error">{reviewError}</div> : null}
          <p className="tiny muted" style={{ marginTop: 8 }}>
            只有已完成订单的实际购买顾客可以评价，每个订单商品只能评价一次。
          </p>
        </Sheet>
      ) : null}
    </div>
  )
}
