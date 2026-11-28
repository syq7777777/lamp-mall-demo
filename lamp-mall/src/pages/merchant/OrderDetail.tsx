import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import * as api from '../../api'
import type { Order } from '../../types'
import { Icon } from '../../components/Icon'
import { Loading, Note, Sheet, StatusBadge } from '../../components/ui'
import { dateTime, money, orderStatusMeta } from '../../lib/format'
import { errorMessage, useApp } from '../../state/AppContext'

const carriers = ['顺丰速运', '中通快递', '圆通速递', '京东物流', '德邦物流']

export const MerchantOrderDetail = () => {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { toast } = useApp()
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sheet, setSheet] = useState<'reject' | 'ship' | null>(null)
  const [reason, setReason] = useState('')
  const [ship, setShip] = useState({ carrier: carriers[0], trackingNo: '', voucher: '发货凭证 · 面单截图.png' })
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const load = () => {
    api
      .getOrder(id)
      .then(setOrder)
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const act = async (fn: () => Promise<Order>, text: string) => {
    setBusy(true)
    setFormError(null)
    try {
      const next = await fn()
      setOrder(next)
      setSheet(null)
      toast(text, 'success')
    } catch (err) {
      setFormError(errorMessage(err))
      toast(errorMessage(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Loading text="正在取订单" />

  if (error || !order) {
    return (
      <div className="admin-page">
        <Note tone="red" icon="alert">
          {error ?? '订单不存在'}
        </Note>
        <Link to="/orders" className="btn btn-ghost" style={{ marginTop: 12 }}>
          返回订单列表
        </Link>
      </div>
    )
  }

  const meta = orderStatusMeta[order.status]

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <h1>订单 {order.no}</h1>
          <p>顾客 {order.customerName} · 下单时间 {dateTime(order.createdAt)}</p>
        </div>
        <div className="row">
          <StatusBadge status={order.status} />
          <button className="btn btn-ghost" onClick={() => navigate('/orders')}>
            返回列表
          </button>
        </div>
      </header>

      <div className="status-strip">
        <div>
          <span className="tiny muted">当前状态</span>
          <strong>{meta.label}</strong>
          <span className="tiny muted">{meta.hint}</span>
        </div>
        <div className="status-strip-actions">
          {order.status === 'pending_payment' ? (
            <span className="tiny" style={{ color: 'rgba(247,242,232,.6)' }}>
              等待顾客完成支付，暂不可操作
            </span>
          ) : null}
          {order.status === 'pending_confirm' ? (
            <>
              <button
                className="btn btn-primary"
                disabled={busy}
                onClick={() => void act(() => api.merchantConfirmOrder(order.id), '已确认订单，进入待发货')}
              >
                确认订单
              </button>
              <button className="btn btn-danger" onClick={() => setSheet('reject')}>
                拒绝订单
              </button>
            </>
          ) : null}
          {order.status === 'pending_ship' ? (
            <button className="btn btn-primary" onClick={() => setSheet('ship')}>
              <Icon name="truck" size={16} /> 发货并上传凭证
            </button>
          ) : null}
        </div>
      </div>

      <div className="admin-two-col">
        <section className="panel">
          <h2 className="panel-title">商品明细（成交快照）</h2>
          <div className="snapshot-list">
            {order.items.map((item) => (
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
              <dd>¥{money(order.amount)}</dd>
            </div>
          </dl>
          <p className="tiny muted">商家不可修改成交快照；如价格有误，只能取消订单后让顾客重新下单。</p>
        </section>

        <section className="panel">
          <h2 className="panel-title">收货与履约</h2>
          <div className="addr-box">
            <strong>
              {order.address.receiver} <span className="muted tiny">{order.address.phone}</span>
            </strong>
            <p className="tiny muted">
              {order.address.region} {order.address.detail}
            </p>
          </div>
          {order.ship ? (
            <div className="kv-list">
              <div>
                <dt>物流公司</dt>
                <dd>{order.ship.carrier}</dd>
              </div>
              <div>
                <dt>运单号</dt>
                <dd>{order.ship.trackingNo}</dd>
              </div>
              <div>
                <dt>发货凭证</dt>
                <dd>{order.ship.voucher}</dd>
              </div>
            </div>
          ) : (
            <p className="tiny muted">尚未发货。</p>
          )}

          <h3 className="panel-subtitle">支付信息</h3>
          {order.payment ? (
            <div className="kv-list" style={{ marginTop: 0, paddingTop: 0, borderTop: 0 }}>
              <div>
                <dt>支付方式</dt>
                <dd>{order.payment.methodLabel}</dd>
              </div>
              <div>
                <dt>支付金额</dt>
                <dd>¥{money(order.payment.amount)}</dd>
              </div>
              <div>
                <dt>交易号</dt>
                <dd className="mono">{order.payment.transactionId}</dd>
              </div>
              <div>
                <dt>支付时间</dt>
                <dd>{dateTime(order.payment.paidAt)}</dd>
              </div>
            </div>
          ) : (
            <p className="tiny muted">
              {order.status === 'pending_payment' ? '顾客尚未支付。' : '无支付记录（未支付即取消）。'}
            </p>
          )}
          {order.cancelReason ? (
            <Note tone="gray" icon="info">
              取消原因：{order.cancelReason}
            </Note>
          ) : null}
          <h3 className="panel-subtitle">操作时间线</h3>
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
      </div>

      {sheet === 'reject' ? (
        <Sheet
          title="拒绝订单"
          onClose={() => setSheet(null)}
          footer={
            <button
              className="btn btn-danger btn-block"
              disabled={busy}
              onClick={() =>
                void act(() => api.merchantRejectOrder(order.id, reason), '订单已取消，库存已释放')
              }
            >
              确认拒绝并释放库存
            </button>
          }
        >
          <div className="field">
            <label htmlFor="reject-reason">拒绝原因（顾客可见）</label>
            <textarea
              id="reject-reason"
              className="textarea"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="例如：该规格暂时缺货，建议改选同系列 18W 款"
            />
          </div>
          {formError ? <div className="field-error">{formError}</div> : null}
          <Note tone="gray" icon="info">
            拒绝后订单统一进入「已取消」，库存释放，并写入时间线。
          </Note>
        </Sheet>
      ) : null}

      {sheet === 'ship' ? (
        <Sheet
          title="发货信息"
          onClose={() => setSheet(null)}
          footer={
            <button
              className="btn btn-primary btn-block"
              disabled={busy}
              onClick={() => void act(() => api.merchantShipOrder(order.id, ship), '已发货，顾客可查看物流')}
            >
              确认发货
            </button>
          }
        >
          <div className="field">
            <label htmlFor="carrier">物流公司</label>
            <select
              id="carrier"
              className="select"
              value={ship.carrier}
              onChange={(e) => setShip({ ...ship, carrier: e.target.value })}
            >
              {carriers.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="tracking">运单号</label>
            <input
              id="tracking"
              className="input"
              value={ship.trackingNo}
              onChange={(e) => setShip({ ...ship, trackingNo: e.target.value })}
              placeholder="请输入运单号"
            />
          </div>
          <div className="field">
            <label>发货凭证</label>
            <div className="upload-placeholder">
              <Icon name="upload" size={20} />
              <div>
                <strong>{ship.voucher}</strong>
                <p className="tiny muted">演示环境用占位凭证，真实系统需上传面单并做类型/大小校验</p>
              </div>
            </div>
          </div>
          {formError ? <div className="field-error">{formError}</div> : null}
          <Note tone="gray" icon="info">
            发货后订单进入「已发货」，顾客确认收货后完成，之后才能评价。
          </Note>
        </Sheet>
      ) : null}
    </div>
  )
}
