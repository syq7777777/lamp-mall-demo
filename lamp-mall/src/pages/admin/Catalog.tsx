import { Fragment, useEffect, useMemo, useState } from 'react'
import * as api from '../../api'
import type { AdminCatalogRow, SkuOfferBoardRow } from '../../api'
import type { Category, Merchant } from '../../types'
import { Icon } from '../../components/Icon'
import { Empty, Loading, Modal, StatusBadge } from '../../components/ui'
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

export const AdminCatalog = () => {
  const { toast } = useApp()
  const [rows, setRows] = useState<AdminCatalogRow[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [merchants, setMerchants] = useState<Merchant[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<TabKey>('on_sale')
  const [keyword, setKeyword] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [expanded, setExpanded] = useState<string | null>(null)
  const [boards, setBoards] = useState<Record<string, SkuOfferBoardRow[]>>({})
  const [modal, setModal] = useState<'add' | 'edit' | 'bulk' | 'collect' | null>(null)
  const [editing, setEditing] = useState<AdminCatalogRow | null>(null)
  const [form, setForm] = useState({ title: '', categoryId: '', merchantId: '', price: '', stock: '', url: '' })
  const [busy, setBusy] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const [catalog, cats, ms] = await Promise.all([
        api.listAdminCatalog(),
        api.getCategories(),
        api.listAdminMerchants(),
      ])
      setRows(catalog)
      setCategories(cats)
      setMerchants(ms)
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
    const byTab = (key: TabKey) => {
      if (key === 'on_sale') return alive.filter((r) => r.spu.status === 'on_sale')
      if (key === 'warehouse') return alive.filter((r) => WAREHOUSE.includes(r.spu.status))
      if (key === 'sold_out') return alive.filter((r) => r.totalStock === 0)
      if (key === 'low_stock') return alive.filter((r) => r.totalStock > 0 && r.totalStock <= LOW_STOCK)
      return rows.filter((r) => r.spu.recycled)
    }
    const kw = keyword.trim().toLowerCase()
    const searched = byTab(tab).filter((r) => !kw || `${r.spu.id} ${r.spu.title} ${r.merchantName}`.toLowerCase().includes(kw))
    return searched.sort((a, b) => (b.spu.sort || 0) - (a.spu.sort || 0) || b.spu.updatedAt.localeCompare(a.spu.updatedAt))
  }, [rows, tab, keyword])

  const toggleSelect = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  const allChecked = filtered.length > 0 && filtered.every((r) => selected.includes(r.spu.id))

  const toggleExpanded = async (id: string) => {
    if (expanded === id) {
      setExpanded(null)
      return
    }
    setExpanded(id)
    if (!boards[id]) {
      try {
        const board = await api.getAdminOfferBoard(id)
        setBoards((prev) => ({ ...prev, [id]: board }))
      } catch (err) {
        toast(errorMessage(err), 'error')
      }
    }
  }

  const openAdd = () => {
    setEditing(null)
    setForm({ title: '', categoryId: categories[0]?.id || '', merchantId: merchants[0]?.id || '', price: '', stock: '', url: '' })
    setModal('add')
  }

  const openEdit = (row: AdminCatalogRow) => {
    setEditing(row)
    setForm({
      title: row.spu.title,
      categoryId: row.spu.categoryId,
      merchantId: row.spu.merchantId,
      price: String(row.minPrice ?? 0),
      stock: String(row.totalStock),
      url: '',
    })
    setModal('edit')
  }

  const saveProduct = async () => {
    setBusy(true)
    try {
      await api.adminSaveProduct({
        id: editing?.spu.id,
        title: form.title,
        categoryId: form.categoryId,
        merchantId: form.merchantId,
        price: Number(form.price),
        stock: Number(form.stock),
      })
      toast(editing ? '商品已更新' : '商品已添加', 'success')
      setModal(null)
      await load()
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  const collect = async () => {
    if (!form.url.trim()) {
      toast('请粘贴商品链接', 'error')
      return
    }
    setBusy(true)
    try {
      const res = await fetch('/api/collect', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: form.url.trim() }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error((body && body.message) || '采集失败')
      const info = body.data || {}
      await api.adminSaveProduct({
        title: info.title || `采集商品 ${new Date().toLocaleString()}`,
        subtitle: '采集自商品页',
        categoryId: categories[0]?.id || '',
        merchantId: merchants[0]?.id || '',
        price: info.price > 0 ? info.price : 999,
        stock: 10,
        images: Array.isArray(info.images) ? info.images : [],
        miniImages: Array.isArray(info.cloudImages) ? info.cloudImages : [],
        description: info.description || '',
      })
      toast(`已采集「${info.title || '商品'}」，请核对图文与价格`, 'success')
      setModal(null)
      await load()
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  const bulkOff = async () => {
    if (!selected.length) return
    const count = await api.adminBulkSetOnSale(selected, false)
    toast(`已下架 ${count} 个商品`, 'success')
    setSelected([])
    await load()
  }

  const bulkCategory = async () => {
    if (!selected.length) return
    const count = await api.adminBulkSetCategory(selected, form.categoryId)
    toast(`已修改 ${count} 个商品的分类`, 'success')
    setModal(null)
    setSelected([])
    await load()
  }

  const exportCsv = () => {
    const header = ['商品ID', '商品名称', '商家', '分类', '最低价', '销量', '库存', '状态']
    const lines = filtered.map((r) => [
      r.spu.id,
      r.spu.title,
      r.merchantName,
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
    a.download = `商品列表-${Date.now()}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const recycle = async (row: AdminCatalogRow, value: boolean) => {
    await api.adminSetRecycled(row.spu.id, value)
    toast(value ? '已移入回收站' : '已恢复商品', 'success')
    await load()
  }

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <h1>商品管理</h1>
          <p>平台商品总览：出售中、仓库、售罄、警戒库存与回收站；展开商品可查看每个 SKU 下所有商家报价。</p>
        </div>
        <button className="btn btn-ghost" onClick={() => void load()}>
          <Icon name="refresh" size={16} /> 刷新
        </button>
      </header>
      <div className="row" style={{ marginBottom: 14 }}>
        <input className="input" style={{ maxWidth: 320 }} placeholder="搜索商品名称 / 商品ID / 商家" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
      </div>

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
        <button className="btn btn-primary" onClick={openAdd}>
          <Icon name="plus" size={16} /> 添加商品
        </button>
        <button className="btn btn-ghost" onClick={() => setModal('collect')}>
          商品采集
        </button>
        <button className="btn btn-ghost" disabled={!selected.length} onClick={() => setModal('bulk')}>
          批量修改
        </button>
        <button className="btn btn-ghost" disabled={!selected.length} onClick={() => void bulkOff()}>
          批量下架
        </button>
        <button className="btn btn-ghost" onClick={exportCsv}>
          导出
        </button>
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
                  <input
                    type="checkbox"
                    checked={allChecked}
                    onChange={(e) =>
                      setSelected(e.target.checked ? filtered.map((r) => r.spu.id) : [])
                    }
                  />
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
                <th style={{ width: 200 }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => {
                const open = expanded === row.spu.id
                return (
                  <Fragment key={row.spu.id}>
                    <tr className={open ? 'row-open' : ''}>
                      <td>
                        <input
                          type="checkbox"
                          checked={selected.includes(row.spu.id)}
                          onChange={() => toggleSelect(row.spu.id)}
                        />
                      </td>
                      <td>
                        <button className="icon-btn" onClick={() => void toggleExpanded(row.spu.id)} aria-label="展开 SKU">
                          <Icon name="chevronDown" size={16} className={open ? 'rotated' : ''} />
                        </button>
                      </td>
                      <td className="tiny muted nowrap">{row.spu.id}</td>
                      <td>
                        <img className="thumb-sm" src={row.spu.images[0]} alt={row.spu.title} />
                      </td>
                      <td>
                        <strong>{row.spu.title}</strong>
                        <div className="tiny muted">{row.merchantName}</div>
                      </td>
                      <td className="tiny muted nowrap">
                        {categories.find((c) => c.id === row.spu.categoryId)?.name || row.spu.categoryId}
                      </td>
                      <td className="num">{row.minPrice ? `¥${money(row.minPrice)}` : '未报价'}</td>
                      <td className="num">{row.spu.sales}</td>
                      <td className="num">{row.totalStock}</td>
                      <td className="num">{row.spu.sort ?? 0}</td>
                      <td>
                        {row.spu.recycled ? (
                          <span className="badge badge-amber">回收站</span>
                        ) : (
                          <StatusBadge kind="spu" status={row.spu.status} />
                        )}
                      </td>
                      <td>
                        <div className="row-actions">
                          {!row.spu.recycled ? (
                            <label className="tiny" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                              <input
                                type="checkbox"
                                checked={row.spu.status === 'on_sale'}
                                onChange={() => void api.adminBulkSetOnSale([row.spu.id], row.spu.status !== 'on_sale').then(load)}
                              />
                              上架
                            </label>
                          ) : null}
                          <button className="btn btn-ghost btn-sm" onClick={() => openEdit(row)}>
                            编辑
                          </button>
                          <button className="btn btn-quiet btn-sm" onClick={() => void recycle(row, !row.spu.recycled)}>
                            {row.spu.recycled ? '恢复' : '更多'}
                          </button>
                        </div>
                      </td>
                    </tr>
                    {open ? (
                      <tr>
                        <td colSpan={12}>
                          <div className="sku-board">
                            {(boards[row.spu.id] || []).map((boardRow) => (
                              <div key={boardRow.sku.id} className="sku-board-row">
                                <div className="sku-board-label">
                                  <strong>{boardRow.sku.label}</strong>
                                  <span className="tiny muted">SKU {boardRow.sku.id}</span>
                                </div>
                                <div className="sku-board-offers">
                                  {boardRow.offers.length ? (
                                    boardRow.offers.map((offer) => (
                                      <div key={offer.id} className="mini-offer">
                                        <span className="mini-offer-merchant">{offer.merchantName}</span>
                                        <span className="mini-offer-price">¥{money(offer.price)}</span>
                                        <span className="tiny muted">
                                          库存 {offer.stock} · 至 {dateOnly(offer.validTo)}
                                        </span>
                                      </div>
                                    ))
                                  ) : (
                                    <p className="tiny muted">该规格暂无商家报价。</p>
                                  )}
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

      {modal === 'add' || modal === 'edit' ? (
        <Modal
          title={modal === 'edit' ? '编辑商品' : '添加商品'}
          onClose={() => setModal(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setModal(null)}>取消</button>
              <button className="btn btn-primary" disabled={busy} onClick={() => void saveProduct()}>保存</button>
            </>
          }
        >
          <div className="col" style={{ gap: 12 }}>
            <div className="field"><label>商品名称</label><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            <div className="field"><label>商品分类</label>
              <select className="input" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="field"><label>商家</label>
              <select className="input" value={form.merchantId} onChange={(e) => setForm({ ...form, merchantId: e.target.value })}>
                {merchants.map((m) => <option key={m.id} value={m.id}>{m.brand}</option>)}
              </select>
            </div>
            <div className="row" style={{ gap: 10 }}>
              <div className="field"><label>售价</label><input className="input" type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
              <div className="field"><label>库存</label><input className="input" type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></div>
            </div>
          </div>
        </Modal>
      ) : null}

      {modal === 'bulk' ? (
        <Modal
          title="批量修改分类"
          onClose={() => setModal(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setModal(null)}>取消</button>
              <button className="btn btn-primary" onClick={() => void bulkCategory()}>应用到 {selected.length} 个商品</button>
            </>
          }
        >
          <div className="field"><label>目标分类</label>
            <select className="input" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </Modal>
      ) : null}

      {modal === 'collect' ? (
        <Modal
          title="商品采集"
          onClose={() => setModal(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setModal(null)}>取消</button>
              <button className="btn btn-primary" disabled={busy} onClick={() => void collect()}>采集</button>
            </>
          }
        >
          <div className="field"><label>商品链接</label><input className="input" placeholder="https://..." value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} /></div>
          <p className="tiny muted">输入公网商品页链接，自动读取标题、主图、描述与价格；采集后请人工核对。</p>
        </Modal>
      ) : null}
    </div>
  )
}
