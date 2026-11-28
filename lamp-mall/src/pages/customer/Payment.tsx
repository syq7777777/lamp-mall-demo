import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import * as api from '../../api'
import type { Order, PaymentMethod } from '../../types'
import { Icon } from '../../components/Icon'
import { Loading, Note } from '../../components/ui'
import { dateTime, money } from '../../lib/format'
import { errorMessage, useApp } from '../../state/AppContext'

const methods: { key: PaymentMethod; label: string; desc: string; tone: string; mark: string }[] = [
  { key: 'wechat', label: '微信支付', desc: '扫码完成支付', tone: 'wechat', mark: '微' },
  { key: 'alipay', label: '支付宝', desc: '扫码或账号登录', tone: 'alipay', mark: '支' },
  { key: 'card', label: '银行卡', desc: '储蓄卡 / 信用卡', tone: 'card', mark: '卡' },
]

/** 演示用收款码：由订单号确定性生成的图形，不可真实扫码 */
const MockQr = ({ value }: { value: string }) => {
  const cells = useMemo(() => {
    const size = 25
    const grid: boolean[][] = Array.from({ length: size }, () => new Array(size).fill(false))
    let h = 0
    for (let i = 0; i < value.length; i += 1) h = (h * 31 + value.charCodeAt(i)) >>> 0
    const rand = () => {
      h = (h * 1664525 + 1013904223) >>> 0
      return h / 0xffffffff
    }
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) grid[y][x] = rand() > 0.52
    }
    // 三个定位角
    const finder = (ox: number, oy: number) => {
      for (let y = 0; y < 7; y += 1) {
        for (let x = 0; x < 7; x += 1) {
          const edge = x === 0 || y === 0 || x === 6 || y === 6
          const core = x >= 2 && x <= 4 && y >= 2 && y <= 4
          grid[oy + y][ox + x] = edge || core
        }
      }
    }
    finder(0, 0)
    finder(size - 7, 0)
    finder(0, size - 7)
    return grid
  }, [value])

  return (
    <svg className="mock-qr" viewBox="0 0 25 25" role="img" aria-label="演示收款码">
      <rect width="25" height="25" fill="#fff" />
      {cells.map((row, y) =>
        row.map((on, x) => (on ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#14161b" /> : null)),
      )}
    </svg>
  )
}

export const Payment = () => {
  const { orderId = '' } = useParams()
  const navigate = useNavigate()
  const { toast } = useApp()
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [method, setMethod] = useState<PaymentMethod>('wechat')
  const [paying, setPaying] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const [cardNo, setCardNo] = useState('')

  const load = () => {
    setLoading(true)
    api
      .getOrder(orderId)
      .then(setOrder)
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const remain = order?.payDeadline ? Math.max(0, new Date(order.payDeadline).getTime() - now) : 0
  const mm = String(Math.floor(remain / 60000)).padStart(2, '0')
  const ss = String(Math.floor((remain % 60000) / 1000)).padStart(2, '0')
  const expired = remain <= 0

  const pay = async () => {
    if (!order) return
    setPaying(true)
    try {
      const paid = await api.payOrder(order.id, method)
      setOrder(paid)
      toast('支付成功（演示），等待商家确认', 'success')
      window.setTimeout(() => navigate(`/orders/${paid.id}`, { replace: true }), 700)
    } catch (err) {
      toast(errorMessage(err), 'error')
      load()
    } finally {
      setPaying(false)
    }
  }

  if (loading) return <Loading text="正在打开收银台" />

  if (error || !order) {
    return (
      <div className="page site-page">
        <div className="container narrow">
          <Note tone="red" icon="alert">
            {error ?? '订单不存在或无权支付'}
          </Note>
          <Link to="/orders" className="btn btn-ghost" style={{ marginTop: 12 }}>
            返回我的订单
          </Link>
        </div>
      </div>
    )
  }

  if (order.payment) {
    return (
      <div className="page site-page">
        <div className="container narrow">
          <div className="pay-result">
            <span className="pay-result-icon">
              <Icon name="check" size={26} />
            </span>
            <h1>该订单已支付</h1>
            <p>
              {order.payment.methodLabel} · ¥{money(order.payment.amount)} · {dateTime(order.payment.paidAt)}
            </p>
            <Link to={`/orders/${order.id}`} className="btn btn-primary">
              查看订单
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (order.status === 'cancelled') {
    return (
      <div className="page site-page">
        <div className="container narrow">
          <div className="pay-result">
            <span className="pay-result-icon muted">
              <Icon name="clock" size={26} />
            </span>
            <h1>订单已取消</h1>
            <p>{order.cancelReason ?? '支付超时或订单已取消'}</p>
            <Link to="/search" className="btn btn-primary">
              重新挑灯
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page site-page pay-page">
      <div className="container">
        <div className="pay-head">
          <div>
            <Link to={`/orders/${order.id}`} className="back-link">
              <Icon name="arrowLeft" size={16} /> 返回订单
            </Link>
            <h1>收银台</h1>
            <p>课程演示收银台，不会产生真实扣款</p>
          </div>
          <div className={`pay-countdown ${expired ? 'expired' : ''}`}>
            <span>支付剩余时间</span>
            <strong>
              {expired ? '已超时' : `${mm}:${ss}`}
            </strong>
          </div>
        </div>

        <div className="pay-grid">
          <section className="panel pay-summary">
            <h2 className="panel-title">订单信息</h2>
            <div className="pay-merchant">
              <Icon name="shield" size={15} /> {order.merchantName}
              <span className="badge badge-green">资质已通过</span>
            </div>
            <div className="pay-items">
              {order.items.map((item) => (
                <div key={item.id} className="pay-item">
                  <img src={item.image} alt={item.title} />
                  <div>
                    <strong>{item.title}</strong>
                    <p className="tiny muted">{item.skuLabel}</p>
                  </div>
                  <span>¥{money(item.unitPrice)} × {item.qty}</span>
                </div>
              ))}
            </div>
            <dl className="pay-facts">
              <div>
                <dt>订单号</dt>
                <dd>{order.no}</dd>
              </div>
              <div>
                <dt>下单时间</dt>
                <dd>{dateTime(order.createdAt)}</dd>
              </div>
              <div>
                <dt>收货人</dt>
                <dd>
                  {order.address.receiver} {order.address.phone}
                </dd>
              </div>
              <div className="pay-amount">
                <dt>应付金额</dt>
                <dd>
                  <span className="price-symbol">¥</span>
                  <span className="price">{money(order.amount)}</span>
                </dd>
              </div>
            </dl>

            <ul className="pay-help">
              <li>
                <Icon name="shield" size={15} /> 模拟收银台：点击确认支付即模拟成功，不会真实扣款
              </li>
              <li>
                <Icon name="clock" size={15} /> 15 分钟未支付自动取消订单并释放库存
              </li>
              <li>
                <Icon name="lock" size={15} /> 支付成功后订单进入「待确认」，商家才会看到并处理
              </li>
            </ul>
          </section>

          <section className="panel pay-methods">
            <h2 className="panel-title">选择支付方式</h2>
            <div className="method-list">
              {methods.map((m) => (
                <button
                  key={m.key}
                  className={`method-item ${method === m.key ? 'active' : ''}`}
                  onClick={() => setMethod(m.key)}
                  aria-pressed={method === m.key}
                >
                  <span className={`method-logo ${m.tone}`}>{m.mark}</span>
                  <span className="method-main">
                    <strong>{m.label}</strong>
                    <em>{m.desc}</em>
                  </span>
                  <span className="method-radio" aria-hidden="true" />
                </button>
              ))}
            </div>

            <div className="pay-pane">
              {method === 'card' ? (
                <div className="card-pay">
                  <div className="field">
                    <label htmlFor="card-no">银行卡号（演示）</label>
                    <input
                      id="card-no"
                      className="input"
                      value={cardNo}
                      onChange={(e) => setCardNo(e.target.value.replace(/[^\d ]/g, '').slice(0, 23))}
                      placeholder="6222 0000 0000 0000"
                      inputMode="numeric"
                    />
                  </div>
                  <div className="row">
                    <div className="field" style={{ flex: 1 }}>
                      <label htmlFor="card-exp">有效期</label>
                      <input id="card-exp" className="input" placeholder="MM/YY" />
                    </div>
                    <div className="field" style={{ flex: 1 }}>
                      <label htmlFor="card-cvv">安全码</label>
                      <input id="card-cvv" className="input" placeholder="CVV" inputMode="numeric" />
                    </div>
                  </div>
                  <p className="tiny muted">演示环境不校验卡号，也不会向任何支付机构发起请求。</p>
                </div>
              ) : (
                <div className="qr-pay">
                  <MockQr value={`${order.no}-${method}`} />
                  <div>
                    <strong>请使用{method === 'wechat' ? '微信' : '支付宝'}扫一扫</strong>
                    <p className="tiny muted">演示收款码，无法真实付款；点击下方按钮模拟支付结果。</p>
                    <span className={`badge badge-${method === 'wechat' ? 'green' : 'blue'}`}>
                      {method === 'wechat' ? '微信支付通道' : '支付宝通道'} · 演示
                    </span>
                  </div>
                </div>
              )}
            </div>

            <Note tone="amber" icon="alert">
              这是课程作业演示：支付由前端模拟，不代表真实资金到账。接入真实支付时，必须由服务端创建预支付单、
              校验金额并由第三方回调验签后才能把订单置为已支付。
            </Note>

            <div className="pay-actions">
              <button className="btn btn-primary btn-lg btn-block" disabled={paying || expired} onClick={() => void pay()}>
                {paying ? '支付处理中…' : expired ? '支付已超时' : `确认支付 ¥${money(order.amount)}`}
              </button>
              <div className="pay-actions-foot">
                <button
                  className="link"
                  onClick={() => toast('（演示）支付失败：通道繁忙，请稍后重试', 'error')}
                >
                  模拟支付失败
                </button>
                <button
                  className="link"
                  onClick={() => {
                    void api.cancelOrder(order.id).then(() => {
                      toast('订单已取消')
                      navigate(`/orders/${order.id}`)
                    })
                  }}
                >
                  取消订单
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
