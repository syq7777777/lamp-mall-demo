import { useEffect, useState } from 'react'
import * as api from '../../api'
import type { Spu } from '../../types'
import { Icon } from '../../components/Icon'
import { Empty, Loading, Note, StatusBadge } from '../../components/ui'
import { dateTime } from '../../lib/format'
import { categories } from '../../data/seed'
import { errorMessage, useApp } from '../../state/AppContext'
import { ReviewModal } from './ReviewModal'

type TabKey = 'pending' | 'approved' | 'rejected' | 'all'

const tabs: { key: TabKey; label: string }[] = [
  { key: 'pending', label: '待审核' },
  { key: 'approved', label: '已批准 / 在售' },
  { key: 'rejected', label: '已驳回' },
  { key: 'all', label: '全部商品' },
]

const catName = (id: string) => categories.find((c) => c.id === id)?.name ?? id

export const AdminProducts = () => {
  const { toast } = useApp()
  const [rows, setRows] = useState<api.AdminProductRow[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<TabKey>('pending')
  const [active, setActive] = useState<api.AdminProductRow | null>(null)
  const [busy, setBusy] = useState(false)

  const load = () => {
    setLoading(true)
    api
      .listAdminProducts()
      .then(setRows)
      .catch((err) => toast(errorMessage(err), 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const shown = rows.filter((row) => {
    if (tab === 'all') return true
    if (tab === 'approved') return ['approved', 'on_sale'].includes(row.spu.status)
    return row.spu.status === tab
  })

  const review = async (pass: boolean, note: string) => {
    if (!active) return
    setBusy(true)
    try {
      await api.reviewProduct(active.spu.id, pass, note)
      toast(pass ? '商品已通过审核' : '商品已驳回', 'success')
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
          <h1>商品审核</h1>
          <p>审核商品图文、灯具属性与分类；通过后商家才能提交报价并上架。</p>
        </div>
        <button className="btn btn-ghost" onClick={load}>
          <Icon name="refresh" size={16} /> 刷新
        </button>
      </header>

      <div className="tabs admin-tabs">
        {tabs.map((t) => (
          <button key={t.key} aria-selected={tab === t.key} onClick={() => setTab(t.key)}>
            {t.label}
            <span className="tab-count">
              {t.key === 'all'
                ? rows.length
                : rows.filter((r) =>
                    t.key === 'approved'
                      ? ['approved', 'on_sale'].includes(r.spu.status)
                      : r.spu.status === t.key,
                  ).length}
            </span>
          </button>
        ))}
      </div>

      {loading ? (
        <Loading text="正在读取商品" />
      ) : shown.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>商品</th>
                <th>商家</th>
                <th>分类 / 空间</th>
                <th>SKU</th>
                <th>状态</th>
                <th>更新时间</th>
                <th style={{ width: 130 }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr key={row.spu.id}>
                  <td>
                    <div className="product-cell">
                      <img src={row.spu.images[0]} alt={row.spu.title} />
                      <span>
                        <strong>{row.spu.title}</strong>
                        <em className="tiny muted">{row.spu.subtitle}</em>
                      </span>
                    </div>
                  </td>
                  <td className="tiny">{row.merchantName}</td>
                  <td className="tiny muted">
                    {catName(row.spu.categoryId)} · {row.spu.space}
                  </td>
                  <td>{row.spu.skus.length}</td>
                  <td>
                    <StatusBadge kind="spu" status={row.spu.status} />
                  </td>
                  <td className="tiny muted nowrap">{dateTime(row.spu.updatedAt)}</td>
                  <td>
                    {row.spu.status === 'pending' ? (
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
        <Empty icon="box" title="当前分组没有商品" text="切换上方分组查看其他状态的商品。" />
      )}

      {active ? (
        <ReviewModal
          title={`商品审核 · ${active.spu.title}`}
          subtitle={`${active.merchantName} · 更新于 ${dateTime(active.spu.updatedAt)}`}
          onClose={() => setActive(null)}
          done={active.spu.status !== 'pending' || busy}
          onApprove={(note) => void review(true, note)}
          onReject={(note) => void review(false, note)}
        >
          <div className="review-images">
            {active.spu.images.map((src, i) => (
              <img key={`${i}-${src.slice(-16)}`} src={src} alt={`商品图 ${i + 1}`} />
            ))}
          </div>

          <div className="review-grid">
            <div>
              <span className="tiny muted">分类</span>
              <strong>{catName(active.spu.categoryId)}</strong>
            </div>
            <div>
              <span className="tiny muted">适用空间</span>
              <strong>{active.spu.space}</strong>
            </div>
            <div>
              <span className="tiny muted">风格</span>
              <strong>{active.spu.style}</strong>
            </div>
            <div>
              <span className="tiny muted">品牌</span>
              <strong>{active.spu.brand}</strong>
            </div>
          </div>

          <p className="review-desc">{active.spu.description}</p>
          <ul className="review-features">
            {active.spu.features.map((f) => (
              <li key={f}>
                <Icon name="check" size={13} /> {f}
              </li>
            ))}
          </ul>

          <h4 className="review-subtitle">SKU 规格</h4>
          <div className="table-wrap">
            <table className="table table-compact">
              <thead>
                <tr>
                  <th>规格组合</th>
                  <th>功率</th>
                  <th>色温</th>
                  <th>尺寸</th>
                  <th>材质</th>
                </tr>
              </thead>
              <tbody>
                {active.spu.skus.map((s: Spu['skus'][number]) => (
                  <tr key={s.id}>
                    <td>{s.label}</td>
                    <td>{s.spec.power}</td>
                    <td>{s.spec.colorTemp}</td>
                    <td>{s.spec.size}</td>
                    <td>{s.spec.material}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {active.spu.status !== 'pending' ? (
            <Note tone="gray" icon="info">
              当前状态为「{active.spu.status}」，审核意见：{active.spu.reviewNote ?? '—'}
            </Note>
          ) : null}
        </ReviewModal>
      ) : null}
    </div>
  )
}
