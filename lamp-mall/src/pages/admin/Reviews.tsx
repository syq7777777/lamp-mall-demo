import { useEffect, useState } from 'react'
import * as api from '../../api'
import type { Review } from '../../types'
import { Icon } from '../../components/Icon'
import { Empty, Loading, Modal } from '../../components/ui'
import { dateTime, stars } from '../../lib/format'
import { errorMessage, useApp } from '../../state/AppContext'

const mediaSrc = (src?: string) => src && src.indexOf('cloud://') === 0 ? `/api/media?fileId=${encodeURIComponent(src)}` : src
const PAGE_SIZE = 30

export const AdminReviews = () => {
  const { toast } = useApp()
  const [rows, setRows] = useState<api.AdminReviewRow[]>([])
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [active, setActive] = useState<api.AdminReviewRow | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [replyTarget, setReplyTarget] = useState<api.AdminReviewRow | null>(null)
  const [replyText, setReplyText] = useState('')

  const load = () => {
    setLoading(true)
    api
      .listAdminReviews()
      .then((data) => { setRows(data); setPage(1) })
      .catch((err) => toast(errorMessage(err), 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const apply = async () => {
    if (!active) return
    setBusy(true)
    try {
      const next: Review['status'] = active.review.status === 'visible' ? 'hidden' : 'visible'
      await api.setReviewVisibility(active.review.id, next, note)
      toast(next === 'hidden' ? '评价已隐藏' : '评价已恢复展示', 'success')
      setActive(null)
      setNote('')
      load()
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  const saveReply = async () => {
    if (!replyTarget || !replyText.trim()) return
    try {
      await api.replyReview(replyTarget.review.id, replyText)
      toast('回复已保存', 'success')
      setReplyTarget(null)
      setReplyText('')
      load()
    } catch (err) {
      toast(errorMessage(err), 'error')
    }
  }

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount)
  const pageRows = rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <h1>评价管理</h1>
          <p>处理违规或异常评价；隐藏/恢复都会记录操作人、原因与时间。</p>
        </div>
        <button className="btn btn-ghost" onClick={load}>
          <Icon name="refresh" size={16} /> 刷新
        </button>
      </header>

      {loading ? (
        <Loading text="正在读取评价" />
      ) : rows.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>商品</th>
                <th>商家</th>
                <th>顾客</th>
                <th>评分</th>
                <th>内容</th>
                <th>追评</th>
                <th>回复</th>
                <th>状态</th>
                <th>时间</th>
                <th style={{ width: 120 }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((row) => (
                <tr key={row.review.id}>
                  <td className="ellipsis">{row.spuTitle}</td>
                  <td className="tiny">{row.merchantName}</td>
                  <td className="tiny">{row.review.customerName}</td>
                  <td className="tiny" style={{ color: 'var(--amber-600)' }}>
                    {stars(row.review.rating)}
                  </td>
                  <td style={{ maxWidth: 320 }}>{row.review.content}</td>
                  <td style={{ maxWidth: 260 }}>
                    {row.review.followUp ? (
                      <div>
                        <div>{row.review.followUp.content}</div>
                        <div className="row" style={{ gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                          {(row.review.followUp.images || []).map((src) => (
                            <a key={src} href={mediaSrc(src)} target="_blank" rel="noreferrer">
                              <img src={mediaSrc(src)} alt="追评图片" style={{ width: 54, height: 40, objectFit: 'cover', borderRadius: 4 }} />
                            </a>
                          ))}
                          {(row.review.followUp.videos || []).map((src) => (
                            <video key={src} src={mediaSrc(src)} controls style={{ width: 100, height: 56, borderRadius: 4 }} />
                          ))}
                        </div>
                      </div>
                    ) : '—'}
                  </td>
                  <td className="tiny muted" style={{ maxWidth: 220 }}>{row.review.reply || '—'}</td>
                  <td>
                    <span className={`badge ${row.review.status === 'visible' ? 'badge-green' : 'badge-gray'}`}>
                      {row.review.status === 'visible' ? '展示中' : '已隐藏'}
                    </span>
                  </td>
                  <td className="tiny muted nowrap">{dateTime(row.review.createdAt)}</td>
                  <td>
                    <div className="row-actions">
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setReplyTarget(row)
                          setReplyText(row.review.reply || '')
                        }}
                      >
                        回复
                      </button>
                      <button
                        className="btn btn-quiet btn-sm"
                        disabled={busy}
                        onClick={() => {
                        setActive(row)
                        setNote('')
                      }}
                    >
                      {row.review.status === 'visible' ? '隐藏评价' : '恢复展示'}
                    </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty icon="star" title="还没有评价" text="顾客完成订单并提交评价后会出现在这里。" />
      )}
      {!loading && rows.length > PAGE_SIZE ? (
        <div className="row" style={{ justifyContent: 'space-between', marginTop: 12 }}>
          <span className="tiny muted">共 {rows.length} 条，第 {safePage}/{pageCount} 页</span>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn btn-ghost btn-sm" disabled={safePage <= 1} onClick={() => setPage(Math.max(1, safePage - 1))}>上一页</button>
            <button className="btn btn-ghost btn-sm" disabled={safePage >= pageCount} onClick={() => setPage(Math.min(pageCount, safePage + 1))}>下一页</button>
          </div>
        </div>
      ) : null}

      {active ? (
        <div className="overlay overlay-center" onClick={() => setActive(null)} role="presentation">
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="sheet-head">
              <div className="sheet-title">
                {active.review.status === 'visible' ? '隐藏评价' : '恢复评价展示'}
              </div>
              <button className="icon-btn" onClick={() => setActive(null)} aria-label="关闭">
                <Icon name="close" size={20} />
              </button>
            </div>
            <div className="review-quote">
              <div className="review-head">
                <strong>{active.review.customerName}</strong>
                <span className="tiny" style={{ color: 'var(--amber-600)' }}>
                  {stars(active.review.rating)}
                </span>
                <span className="tiny muted">{dateTime(active.review.createdAt)}</span>
              </div>
              <p>{active.review.content}</p>
              {active.review.images?.length ? (
                <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                  {active.review.images.map((src, index) => (
                    <a key={`${src}-${index}`} href={mediaSrc(src)} target="_blank" rel="noreferrer">
                      <img src={mediaSrc(src)} alt="评价图片" style={{ width: 88, height: 66, objectFit: 'cover', borderRadius: 6 }} />
                    </a>
                  ))}
                </div>
              ) : null}
              {active.review.videos?.length ? (
                <div style={{ marginTop: 8 }}>
                  {active.review.videos.map((src, index) => (
                    <video key={`${src}-${index}`} src={mediaSrc(src)} controls style={{ width: 220, height: 140, borderRadius: 6, marginRight: 8 }} />
                  ))}
                </div>
              ) : null}
            </div>
            <div className="field" style={{ marginTop: 12 }}>
              <label htmlFor="review-hide-note">处置原因（写入审计日志）</label>
              <textarea
                id="review-hide-note"
                className="textarea"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="例如：包含广告与外部联系方式"
              />
            </div>
            <div className="review-actions">
              <button className="btn btn-ghost" onClick={() => setActive(null)}>
                取消
              </button>
              <button
                className={`btn ${active.review.status === 'visible' ? 'btn-danger' : 'btn-primary'}`}
                disabled={busy}
                onClick={() => void apply()}
              >
                {active.review.status === 'visible' ? '确认隐藏' : '确认恢复'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {replyTarget ? (
        <Modal
          title="回复商品评价"
          onClose={() => setReplyTarget(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setReplyTarget(null)}>取消</button>
              <button className="btn btn-primary" onClick={() => void saveReply()}>保存回复</button>
            </>
          }
        >
          <div className="field">
            <label htmlFor="review-reply-text">回复内容</label>
            <textarea
              id="review-reply-text"
              className="textarea"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="回复顾客的评价"
            />
          </div>
          <p className="tiny muted">顾客商品详情会显示这条回复。</p>
        </Modal>
      ) : null}
    </div>
  )
}
