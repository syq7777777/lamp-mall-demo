import { useEffect, useState } from 'react'
import * as api from '../../api'
import { Icon } from '../../components/Icon'
import { Empty, Loading, Note, StatusBadge } from '../../components/ui'
import { dateOnly, dateTime, money } from '../../lib/format'
import { errorMessage, useApp } from '../../state/AppContext'
import { ReviewModal } from './ReviewModal'

const mediaSrc = (src?: string) => src && src.indexOf('cloud://') === 0 ? `/api/media?fileId=${encodeURIComponent(src)}` : src

export const AdminOffers = () => {
  const { toast } = useApp()
  const [rows, setRows] = useState<api.AdminOfferRow[]>([])
  const [loading, setLoading] = useState(true)
  const [active, setActive] = useState<api.AdminOfferRow | null>(null)
  const [busy, setBusy] = useState(false)
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'active' | 'rejected'>('all')

  const load = () => {
    setLoading(true)
    api
      .listAdminOffers()
      .then(setRows)
      .catch((err) => toast(errorMessage(err), 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const shown = statusFilter === 'all' ? rows : rows.filter((r) => r.offer.status === statusFilter)

  const review = async (pass: boolean, note: string) => {
    if (!active) return
    setBusy(true)
    try {
      await api.reviewOffer(active.offer.id, pass, note)
      toast(pass ? '报价已通过并生效' : '报价已驳回', 'success')
      setActive(null)
      load()
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <h1>报价审核</h1>
          <p>审核商家报价与库存有效期；同一 SKU 只保留一条生效报价，旧报价自动失效。</p>
        </div>
        <button className="btn btn-ghost" onClick={load}>
          <Icon name="refresh" size={16} /> 刷新
        </button>
      </header>


      {loading ? (
        <Loading text="正在读取报价" />
      ) : shown.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>商品</th>
                <th>SKU 规格</th>
                <th>报价图</th>
                <th>商家</th>
                <th className="num">报价</th>
                <th className="num">库存</th>
                <th>有效期</th>
                <th>
                  <select
                    aria-label="按状态筛选报价"
                    className="input"
                    style={{ width: 110, padding: '3px 6px', fontSize: 12 }}
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                  >
                    <option value="all">全部状态</option>
                    <option value="pending">待审核</option>
                    <option value="active">生效中</option>
                    <option value="rejected">已驳回</option>
                  </select>
                </th>
                <th style={{ width: 120 }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr key={row.offer.id}>
                  <td>
                    <div className="product-inline">
                      <img src={row.spu.images[0]} alt={row.spu.title} />
                      <span className="ellipsis">{row.spu.title}</span>
                    </div>
                  </td>
                  <td className="tiny muted">{row.skuLabel}</td>
                  <td>{row.offer.image ? <a href={mediaSrc(row.offer.image)} target="_blank" rel="noreferrer"><img src={mediaSrc(row.offer.image)} alt="报价图" style={{ width: 56, height: 42, objectFit: 'cover', borderRadius: 4 }} /></a> : '—'}</td>
                  <td className="tiny">{row.merchantName}</td>
                  <td className="num">¥{money(row.offer.price)}</td>
                  <td className="num">{row.offer.stock} {row.offer.unit === '个' ? '个' : '件'}</td>
                  <td className="tiny muted nowrap">{dateOnly(row.offer.validTo)}</td>
                  <td>
                    <StatusBadge kind="offer" status={row.offer.status} />
                  </td>
                  <td>
                    {row.offer.status === 'pending' ? (
                      <button className="btn btn-primary btn-sm" onClick={() => setActive(row)}>
                        去审核
                      </button>
                    ) : (
                      <button className="btn btn-quiet btn-sm" onClick={() => setActive(row)}>
                        查看
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty icon="tag" title="暂无报价" text="还没有商家提交报价。" />
      )}

      {active ? (
        <ReviewModal
          title="报价审核"
          subtitle={`${active.merchantName} · ${active.spu.title}`}
          onClose={() => setActive(null)}
          done={active.offer.status !== 'pending' || busy}
          onApprove={(note) => void review(true, note)}
          onReject={(note) => void review(false, note)}
        >
          <div className="review-grid">
            <div>
              <span className="tiny muted">SKU 规格</span>
              <strong>{active.skuLabel}</strong>
            </div>
            <div>
              <span className="tiny muted">报价金额</span>
              <strong className="price">¥{money(active.offer.price)}</strong>
            </div>
            <div>
              <span className="tiny muted">库存</span>
              <strong>{active.offer.stock} {active.offer.unit === '个' ? '个' : '件'}</strong>
            </div>
            <div>
              <span className="tiny muted">有效期至</span>
              <strong>{dateOnly(active.offer.validTo)}</strong>
            </div>
            <div>
              <span className="tiny muted">送审时间</span>
              <strong>{active.offer.submittedAt ? dateTime(active.offer.submittedAt) : '—'}</strong>
            </div>
            <div>
              <span className="tiny muted">当前状态</span>
              <strong>
                <StatusBadge kind="offer" status={active.offer.status} />
              </strong>
            </div>
          </div>

          <Note tone="gray" icon="info">
            通过后该报价立即生效；若同商家同 SKU 已有生效报价，旧报价会在同一事务里自动失效。
          </Note>

          {active.offer.status !== 'pending' ? (
            <Note tone="gray" icon="info">
              审核意见：{active.offer.reviewNote ?? '—'}
            </Note>
          ) : null}
        </ReviewModal>
      ) : null}
    </div>
  )
}
