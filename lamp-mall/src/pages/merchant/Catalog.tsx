import { Fragment, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import * as api from '../../api'
import type { MerchantProductRow, SkuOfferBoardRow } from '../../api'
import type { Category } from '../../types'
import { Icon } from '../../components/Icon'
import { Empty, Loading, StatusBadge } from '../../components/ui'
import { money, dateOnly } from '../../lib/format'
import { errorMessage, useApp } from '../../state/AppContext'

type TabKey = 'on_sale' | 'warehouse' | 'sold_out' | 'low_stock' | 'recycle'
const tabs: { key: TabKey; label: string }[] = [
  { key: 'on_sale', label: '出售中的商品' },
  { key: 'warehouse', label: '仓库中的商品' },
  { key: 'sold_out', label: '已经售罄商品' },
  { key: 'low_stock', label: '警戒库存商品' },
  { key: 'recycle', label: '回收站的商品' },
]
const WAREHOUSE = ['draft', 'pending', 'approved', 'off_sale', 'rejected']
const LOW_STOCK = 10

export const MerchantCatalog = () => {
  const { toast } = useApp()
  const navigate = useNavigate()
  const [rows, setRows] = useState<MerchantProductRow[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<TabKey>('on_sale')
  const [selected, setSelected] = useState<string[]>([])
  const [expanded, setExpanded] = useState<string | null>(null)
  const [boards, setBoards] = useState<Record<string, SkuOfferBoardRow[]>>({})
  const [busy, setBusy] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const [list, cats] = await Promise.all([api.listMerchantProducts(), api.getCategories()])
      setRows(list)
      setCategories(cats)
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const filtered = useMemo(() => {
    const alive = rows.filter((r) => !r.spu.recycled)
    if (tab === 'on_sale') return alive.filter((r) => r.spu.status === 'on_sale')
    if (tab === 'warehouse') return alive.filter((r) => WAREHOUSE.includes(r.spu.status))
    if (tab === 'sold_out') return alive.filter((r) => r.totalStock === 0)
    if (tab === 'low_stock') return alive.filter((r) => r.totalStock > 0 && r.totalStock <= LOW_STOCK)
    return rows.filter((r) => r.spu.recycled)
  }, [rows, tab])

  const toggle = async (id: string) => {
    if (expanded === id) {
      setExpanded(null)
      return
    }
    setExpanded(id)
    if (!boards[id]) {
      try {
        setBoards((prev) => ({ ...prev, [id]: [] }))
        const board = await api.getSpuOfferBoard(id)
        setBoards((prev) => ({ ...prev, [id]: board }))
      } catch (err) {
        toast(errorMessage(err), 'error')
      }
    }
  }

  const bulkOff = async () => {
    setBusy(true)
    try {
      let count = 0
      for (const id of selected) {
        const row = rows.find((r) => r.spu.id === id)
        if (row?.spu.status === 'on_sale') {
          await api.setProductOnSale(id, false)
          count += 1
        }
      }
      toast(`已下架 ${count} 个商品`, 'success')
      setSelected([])
      await load()
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  const recycle = async (id: string, value: boolean) => {
    try {
      await api.merchantSetRecycled(id, value)
      toast(value ? '已移入回收站' : '已恢复商品', 'success')
      await load()
    } catch (err) {
      toast(errorMessage(err), 'error')
    }
  }

  const exportCsv = () => {
    const header = ['商品ID', '商品名称', '分类', '最低价', '销量', '库存', '状态']
    const lines = filtered.map((r) => [
      r.spu.id,
      r.spu.title,
      categories.find((c) => c.id === r.spu.categoryId)?.name || r.spu.categoryId,
      r.minPrice ?? '',
      r.spu.sales,
      r.totalStock,
      r.spu.status,
    ])
    const csv = [header, ...lines].map((line) => line.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `我的商品-${Date.now()}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const allChecked = filtered.length > 0 && filtered.every((r) => selected.includes(r.spu.id))

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <h1>商品管理</h1>
          <p>管理自己的商品：出售中、仓库、售罄、警戒库存、回收站；展开商品看每个 SKU 的所有商家报价。</p>
        </div>
        <div className="row">
          <button className="btn btn-ghost" onClick={() => void load()}>
            <Icon name="refresh" size={16} /> 刷新
          </button>
          <Link to="/products/new" className="btn btn-primary">
            <Icon name="plus" size={16} /> 添加商品
          </Link>
        </div>
      </header>

      <div className="tabs admin-tabs">
        {tabs.map((t) => (
          <button key={t.key} aria-selected={tab === t.key} onClick={() => setTab(t.key)}>
            {t.label}
            <span className="tab-count">
              {t.key === 'recycle'
                ? rows.filter((r) => r.spu.recycled).length
                : t.key === 'on_sale'
                  ? rows.filter((r) => !r.spu.recycled && r.spu.status === 'on_sale').length
                  : t.key === 'warehouse'
                    ? rows.filter((r) => !r.spu.recycled && WAREHOUSE.includes(r.spu.status)).length
                    : t.key === 'sold_out'
                      ? rows.filter((r) => !r.spu.recycled && r.totalStock === 0).length
                      : rows.filter((r) => !r.spu.recycled && r.totalStock > 0 && r.totalStock <= LOW_STOCK).length}
            </span>
          </button>
        ))}
      </div>

      <div className="row" style={{ marginBottom: 14, gap: 8, flexWrap: 'wrap' }}>
        <Link to="/products/new" className="btn btn-primary"><Icon name="plus" size={16} /> 添加商品</Link>
        <button className="btn btn-ghost" onClick={exportCsv}>导出</button>
        <button className="btn btn-ghost" disabled={!selected.length || busy} onClick={() => void bulkOff()}>批量下架</button>
        {selected.length ? <span className="tiny muted">已选 {selected.length} 个</span> : null}
      </div>

      {loading ? (
        <Loading text="正在读取商品" />
      ) : filtered.length ? (
        <div className="table-wrap">
          <table className="table product-table">
            <thead>
              <tr>
                <th style={{ width: 36 }}>
                  <input type="checkbox" checked={allChecked} onChange={(e) => setSelected(e.target.checked ? filtered.map((r) => r.spu.id) : [])} />
                </th>
                <th style={{ width: 40 }} />
                <th>商品ID</th>
                <th>商品图</th>
                <th>商品名称</th>
                <th>商品类型</th>
                <th className="num">售价</th>
                <th className="num">销量</th>
                <th className="num">库存</th>
                <th className="num">排序</th>
                <th>状态</th>
                <th style={{ width: 190 }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => {
                const open = expanded === row.spu.id
                return (
                  <Fragment key={row.spu.id}>
                    <tr className={open ? 'row-open' : ''}>
                      <td><input type="checkbox" checked={selected.includes(row.spu.id)} onChange={() => setSelected((p) => p.includes(row.spu.id) ? p.filter((x) => x !== row.spu.id) : [...p, row.spu.id])} /></td>
                      <td><button className="icon-btn" onClick={() => void toggle(row.spu.id)} aria-label="展开 SKU"><Icon name="chevronDown" size={16} className={open ? 'rotated' : ''} /></button></td>
                      <td className="tiny muted nowrap">{row.spu.id}</td>
                      <td><img className="thumb-sm" src={row.spu.images[0]} alt={row.spu.title} /></td>
                      <td><strong>{row.spu.title}</strong><div className="tiny muted">{row.spu.brand}</div></td>
                      <td className="tiny muted nowrap">{categories.find((c) => c.id === row.spu.categoryId)?.name || row.spu.categoryId}</td>
                      <td className="num">{row.minPrice ? `¥${money(row.minPrice)}` : '未报价'}</td>
                      <td className="num">{row.spu.sales}</td>
                      <td className="num">{row.totalStock}</td>
                      <td className="num">{row.spu.sort ?? 0}</td>
                      <td>{row.spu.recycled ? <span className="badge badge-amber">回收站</span> : <StatusBadge kind="spu" status={row.spu.status} />}</td>
                      <td>
                        <div className="row-actions">
                          {!row.spu.recycled ? (
                            <label className="tiny" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                              <input type="checkbox" checked={row.spu.status === 'on_sale'} onChange={() => void api.setProductOnSale(row.spu.id, row.spu.status !== 'on_sale').then(load).catch((e) => toast(errorMessage(e), 'error'))} />
                              上架
                            </label>
                          ) : null}
                          <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/products/${row.spu.id}`)}>编辑</button>
                          <button className="btn btn-quiet btn-sm" onClick={() => void recycle(row.spu.id, !row.spu.recycled)}>{row.spu.recycled ? '恢复' : '更多'}</button>
                        </div>
                      </td>
                    </tr>
                    {open ? (
                      <tr>
                        <td colSpan={12}>
                          <div className="sku-board">
                            {(boards[row.spu.id] || []).map((boardRow) => (
                              <div key={boardRow.sku.id} className="sku-board-row">
                                <div className="sku-board-label"><strong>{boardRow.sku.label}</strong><span className="tiny muted">SKU {boardRow.sku.id}</span></div>
                                <div className="sku-board-offers">
                                  {boardRow.offers.length ? boardRow.offers.map((offer) => (
                                    <div key={offer.id} className={`mini-offer ${offer.isMine ? 'mine' : ''}`}>
                                      <span className="mini-offer-merchant">{offer.merchantName}</span>
                                      <span className="mini-offer-price">¥{money(offer.price)}</span>
                                      <span className="tiny muted">库存 {offer.stock} · 至 {dateOnly(offer.validTo)}</span>
                                    </div>
                                  )) : <p className="tiny muted">该规格暂无商家报价。</p>}
                                </div>
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="当前标签没有商品" text="切换标签或添加商品。" />
      )}
    </div>
  )
}
