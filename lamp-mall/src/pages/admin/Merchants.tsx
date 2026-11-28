import { useEffect, useState } from 'react'
import * as api from '../../api'
import type { Merchant } from '../../types'
import { Icon } from '../../components/Icon'
import { Empty, Loading, Note, StatusBadge } from '../../components/ui'
import { dateTime } from '../../lib/format'
import { errorMessage, useApp } from '../../state/AppContext'
import { ReviewModal } from './ReviewModal'

type TabKey = 'pending' | 'approved' | 'rejected' | 'all'

const tabs: { key: TabKey; label: string }[] = [
  { key: 'pending', label: '待审核' },
  { key: 'approved', label: '已通过' },
  { key: 'rejected', label: '已驳回' },
  { key: 'all', label: '全部商家' },
]

export const AdminMerchants = () => {
  const { toast } = useApp()
  const [rows, setRows] = useState<Merchant[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<TabKey>('pending')
  const [active, setActive] = useState<Merchant | null>(null)
  const [busy, setBusy] = useState(false)
  const [keyword, setKeyword] = useState('')

  const load = () => {
    setLoading(true)
    api
      .listAdminMerchants()
      .then(setRows)
      .catch((err) => toast(errorMessage(err), 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const shown = (tab === 'all' ? rows : rows.filter((m) => m.status === tab)).filter((m) => {
    const kw = keyword.trim().toLowerCase()
    if (!kw) return true
    return `${m.brand} ${m.contactName} ${m.contactPhone}`.toLowerCase().includes(kw)
  })

  const review = async (pass: boolean, note: string) => {
    if (!active) return
    setBusy(true)
    try {
      await api.reviewMerchant(active.id, pass, note)
      toast(pass ? '资质已通过' : '资质已驳回', 'success')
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
          <h1>商家资质</h1>
          <p>审核商家主体与资质材料；未通过审核的商家不能发布商品与报价。</p>
        </div>
        <div className="row">
          <input className="input" style={{ width: 220 }} placeholder="搜索商家名称 / 联系人 / 电话" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
          <button className="btn btn-ghost" onClick={load}>
            <Icon name="refresh" size={16} /> 刷新
          </button>
        </div>
      </header>

      <div className="tabs admin-tabs">
        {tabs.map((t) => (
          <button key={t.key} aria-selected={tab === t.key} onClick={() => setTab(t.key)}>
            {t.label}
            <span className="tab-count">
              {t.key === 'all' ? rows.length : rows.filter((m) => m.status === t.key).length}
            </span>
          </button>
        ))}
      </div>

      {loading ? (
        <Loading text="正在读取商家资质" />
      ) : shown.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>商家</th>
                <th>联系人</th>
                <th>统一社会信用代码</th>
                <th>资质状态</th>
                <th>提交时间</th>
                <th>审核时间</th>
                <th style={{ width: 130 }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((m) => (
                <tr key={m.id}>
                  <td>
                    <div className="admin-entity">
                      <span className="entity-avatar">{m.brand.slice(0, 1)}</span>
                      <span>
                        <strong>{m.brand}</strong>
                        <em className="tiny muted">{m.categories.join(' / ')}</em>
                      </span>
                    </div>
                  </td>
                  <td>
                    {m.contactName}
                    <p className="tiny muted">{m.contactPhone}</p>
                  </td>
                  <td className="mono tiny">{m.licenseNo}</td>
                  <td>
                    <StatusBadge kind="merchant" status={m.status} />
                  </td>
                  <td className="tiny muted nowrap">{m.submittedAt ? dateTime(m.submittedAt) : '—'}</td>
                  <td className="tiny muted nowrap">{m.reviewedAt ? dateTime(m.reviewedAt) : '—'}</td>
                  <td>
                    {m.status === 'pending' ? (
                      <button className="btn btn-primary btn-sm" onClick={() => setActive(m)}>
                        去审核
                      </button>
                    ) : (
                      <button className="btn btn-quiet btn-sm" onClick={() => setActive(m)}>
                        查看
                      </button>
                    )}
                    <button
                      className="btn btn-quiet btn-sm"
                      onClick={() => {
                        if (!window.confirm(`确定${m.blacklisted ? '恢复' : '拉黑'}商家「${m.brand}」？`)) return
                        void api
                          .blacklistMerchant(m.id, !m.blacklisted)
                          .then(() => {
                            toast(m.blacklisted ? '商家已恢复' : '商家已拉黑，报价逻辑失效', 'success')
                            load()
                          })
                          .catch((err) => toast(errorMessage(err), 'error'))
                      }}
                    >
                      {m.blacklisted ? '恢复' : '拉黑'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty icon="shield" title="当前分组没有商家" text="切换上方分组查看其他状态的商家。" />
      )}

      {active ? (
        <ReviewModal
          title={`商家资质 · ${active.brand}`}
          subtitle={`提交时间 ${active.submittedAt ? dateTime(active.submittedAt) : '—'}`}
          onClose={() => setActive(null)}
          done={active.status !== 'pending' || busy}
          onApprove={(note) => void review(true, note)}
          onReject={(note) => void review(false, note)}
        >
          <div className="review-grid">
            <div>
              <span className="tiny muted">商家主体</span>
              <strong>{active.brand}</strong>
            </div>
            <div>
              <span className="tiny muted">联系人</span>
              <strong>{active.contactName}</strong>
            </div>
            <div>
              <span className="tiny muted">联系电话</span>
              <strong>{active.contactPhone}</strong>
            </div>
            <div>
              <span className="tiny muted">统一社会信用代码</span>
              <strong className="mono">{active.licenseNo}</strong>
            </div>
            <div className="span-2">
              <span className="tiny muted">经营类目</span>
              <strong>{active.categories.join(' / ')}</strong>
            </div>
          </div>

          <div className="license-box">
            <Icon name="file" size={20} />
            <div>
              <strong>营业执照与品牌授权</strong>
              <p className="tiny muted">演示环境使用占位材料；真实系统需分级授权访问并做格式/大小校验。</p>
            </div>
            <span className="badge badge-gray">受控文件</span>
          </div>

          {active.history.length ? (
            <>
              <h4 className="review-subtitle">审核记录</h4>
              <ol className="timeline">
                {[...active.history].reverse().map((h, i) => (
                  <li key={`${h.at}-${i}`} className={i === 0 ? 'current' : ''}>
                    <span className="timeline-dot" />
                    <div>
                      <strong>{h.note}</strong>
                      <p className="tiny muted">
                        {dateTime(h.at)} · {h.operator}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </>
          ) : null}

          {active.status !== 'pending' ? (
            <Note tone="gray" icon="info">
              该商家当前状态为「{active.status === 'approved' ? '已通过' : '已驳回'}」，
              如需重新审核需由商家重新提交资质。
            </Note>
          ) : null}
        </ReviewModal>
      ) : null}
    </div>
  )
}
