import { useEffect, useState } from 'react'
import * as api from '../../api'
import { Empty, Loading, StatusBadge } from '../../components/ui'
import { money } from '../../lib/format'
import { errorMessage, useApp } from '../../state/AppContext'

const mediaSrc = (src?: string) => src && src.indexOf('cloud://') === 0 ? `/api/media?fileId=${encodeURIComponent(src)}` : src

export const AdminSkuReview = () => {
  const { toast } = useApp()
  const [rows, setRows] = useState<api.AdminOfferRow[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'active' | 'rejected'>('all')

  const load = () => {
    setLoading(true)
    api
      .listAdminOffers()
      .then(setRows)
      .catch((e) => toast(errorMessage(e), 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const review = async (row: api.AdminOfferRow, pass: boolean) => {
    setBusyId(row.offer.id)
    try {
      await api.reviewOffer(row.offer.id, pass, pass ? 'SKU 审核通过' : 'SKU 审核驳回，请修改后重报')
      toast(pass ? 'SKU 已通过' : 'SKU 已驳回', 'success')
      load()
    } catch (e) {
      toast(errorMessage(e), 'error')
    } finally {
      setBusyId('')
    }
  }

  const grouped = new Map<string, api.AdminOfferRow[]>()
  const visibleRows = statusFilter === 'all' ? rows : rows.filter((row) => row.offer.status === statusFilter)
  visibleRows.forEach((row) => {
    const key = `${row.spu.id}__${row.offer.skuId}`
    grouped.set(key, [...(grouped.get(key) || []), row])
  })
  const groups = Array.from(grouped.values())

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <h1>SKU 审核</h1>
          <p>按商品与 SKU 查看商家报价与库存，逐条通过或驳回；与报价审核独立展示。</p>
        </div>
        <button className="btn btn-ghost" onClick={load}>刷新</button>
      </header>

      {loading ? (
        <Loading text="正在读取 SKU" />
      ) : groups.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>商品</th>
                <th>SKU</th>
                <th>报价图</th>
                <th>商家</th>
                <th className="num">报价</th>
                <th className="num">库存</th>
                <th>
                  <select
                    aria-label="按状态筛选 SKU 报价"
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
                <th style={{ width: 160 }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((group) =>
                group.map((row, index) => (
                  <tr key={row.offer.id}>
                    <td>{index === 0 ? row.spu.title : ''}</td>
                    <td className="tiny">{row.skuLabel}</td>
                    <td>{row.offer.image ? <a href={mediaSrc(row.offer.image)} target="_blank" rel="noreferrer"><img src={mediaSrc(row.offer.image)} alt="报价图" style={{ width: 56, height: 42, objectFit: 'cover', borderRadius: 4 }} /></a> : '—'}</td>
                    <td className="tiny">{row.merchantName}</td>
                    <td className="num">{money(row.offer.price)}</td>
                    <td className="num">{row.offer.stock} {row.offer.unit === '个' ? '个' : '件'}</td>
                    <td><StatusBadge status={row.offer.status} kind="offer" /></td>
                    <td>
                      <div className="row-actions">
                        <button
                          className="btn btn-ghost btn-sm"
                          disabled={busyId === row.offer.id || row.offer.status === 'active'}
                          onClick={() => void review(row, true)}
                        >
                          通过
                        </button>
                        <button
                          className="btn btn-quiet btn-sm"
                          disabled={busyId === row.offer.id || row.offer.status === 'rejected'}
                          onClick={() => void review(row, false)}
                        >
                          驳回
                        </button>
                      </div>
                    </td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="当前状态没有 SKU 报价" text="切换状态筛选或等待商家提交报价。" />
      )}
    </div>
  )
}
