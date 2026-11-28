import { Fragment, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import * as api from '../../api'
import type { MerchantProductRow } from '../../api'
import type { SkuOfferBoardRow } from '../../api'
import { Icon } from '../../components/Icon'
import { Empty, Loading, StatusBadge } from '../../components/ui'
import { money, dateOnly } from '../../lib/format'
import { categories } from '../../data/seed'
import { errorMessage, useApp } from '../../state/AppContext'

type TabKey = 'all' | 'on_sale' | 'warehouse' | 'pending'

const tabs: { key: TabKey; label: string }[] = [
  { key: 'all', label: '全部商品' },
  { key: 'on_sale', label: '出售中的商品' },
  { key: 'warehouse', label: '仓库中的商品' },
  { key: 'pending', label: '审核中' },
]

export const MerchantProducts = () => {
  const { toast } = useApp()
  const navigate = useNavigate()
  const [rows, setRows] = useState<MerchantProductRow[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<TabKey>('all')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [boards, setBoards] = useState<Record<string, SkuOfferBoardRow[]>>({})
  const [busy, setBusy] = useState<string | null>(null)

  const load = () => {
    setLoading(true)
    api
      .listMerchantProducts()
      .then(setRows)
      .catch((err) => toast(errorMessage(err), 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const toggle = async (spuId: string) => {
    if (expanded === spuId) {
      setExpanded(null)
      return
    }
    setExpanded(spuId)
    if (!boards[spuId]) {
      try {
        const board = await api.getSpuOfferBoard(spuId)
        setBoards((prev) => ({ ...prev, [spuId]: board }))
      } catch (err) {
        toast(errorMessage(err), 'error')
      }
    }
  }

  const run = async (key: string, fn: () => Promise<unknown>, text: string) => {
    setBusy(key)
    try {
      await fn()
      toast(text, 'success')
      load()
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setBusy(null)
    }
  }

  const shown = rows.filter((row) => {
    if (tab === 'all') return true
    if (tab === 'on_sale') return row.spu.status === 'on_sale'
    if (tab === 'pending') return row.spu.status === 'pending'
    return ['draft', 'approved', 'off_sale', 'rejected'].includes(row.spu.status)
  })

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <h1>商品管理</h1>
          <p>创建 SPU / SKU，提交审核后按状态上架；展开商品可查看每个 SKU 下的所有商家报价。</p>
        </div>
        <div className="row">
          <button className="btn btn-ghost" onClick={load}>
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
              {t.key === 'all'
                ? rows.length
                : rows.filter((r) =>
                    t.key === 'on_sale'
                      ? r.spu.status === 'on_sale'
                      : t.key === 'pending'
                        ? r.spu.status === 'pending'
                        : ['draft', 'approved', 'off_sale', 'rejected'].includes(r.spu.status),
                  ).length}
            </span>
          </button>
        ))}
      </div>

      {loading ? (
        <Loading text="正在取商品列表" />
      ) : shown.length ? (
        <div className="table-wrap">
          <table className="table product-table">
            <thead>
              <tr>
                <th style={{ width: 44 }} />
                <th>商品</th>
                <th>分类</th>
                <th>SKU</th>
                <th className="num">最低报价</th>
                <th className="num">可售库存</th>
                <th>状态</th>
                <th>更新时间</th>
                <th style={{ width: 244 }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => {
                const isOpen = expanded === row.spu.id
                return (
                  <Fragment key={row.spu.id}>
                    <tr className={isOpen ? 'row-open' : ''}>
                      <td>
                        <button className="icon-btn" onClick={() => void toggle(row.spu.id)} aria-label="展开 SKU">
                          <Icon name="chevronDown" size={16} className={isOpen ? 'rotated' : ''} />
                        </button>
                      </td>
                      <td>
                        <Link to={`/products/${row.spu.id}`} className="product-cell">
                          <img src={row.spu.images[0]} alt={row.spu.title} />
                          <span>
                            <strong>{row.spu.title}</strong>
                            <em className="tiny muted">{row.spu.brand} · {row.spu.space}</em>
                          </span>
                        </Link>
                      </td>
                      <td className="tiny muted nowrap">
                        {categories.find((c) => c.id === row.spu.categoryId)?.name ?? row.spu.categoryId}
                      </td>
                      <td>{row.spu.skus.length}</td>
                      <td className="num">
                        {row.minPrice ? `¥${money(row.minPrice)}` : <span className="muted">未报价</span>}
                      </td>
                      <td className="num">{row.totalStock}</td>
                      <td>
                        <StatusBadge kind="spu" status={row.spu.status} />
                      </td>
                      <td className="tiny muted nowrap">{dateOnly(row.spu.updatedAt)}</td>
                      <td>
                        <div className="row-actions">
                          {['draft', 'rejected'].includes(row.spu.status) ? (
                            <button
                              className="btn btn-ghost btn-sm"
                              disabled={busy === row.spu.id}
                              onClick={() =>
                                void run(row.spu.id, () => api.submitProductForReview(row.spu.id), '已提交商品审核')
                              }
                            >
                              送审
                            </button>
                          ) : null}
                          {row.spu.status === 'pending' ? (
                            <span className="tiny muted">等待平台审核</span>
                          ) : null}
                          {row.spu.status === 'approved' ? (
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={() =>
                                void run(`${row.spu.id}-up`, () => api.setProductOnSale(row.spu.id, true), '商品已上架')
                              }
                            >
                              上架
                            </button>
                          ) : null}
                          {row.spu.status === 'on_sale' ? (
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() =>
                                void run(`${row.spu.id}-down`, () => api.setProductOnSale(row.spu.id, false), '商品已下架')
                              }
                            >
                              下架
                            </button>
                          ) : null}
                          {['off_sale', 'approved'].includes(row.spu.status) && row.activeOfferCount > 0 ? (
                            <button
                              className="btn btn-quiet btn-sm"
                              onClick={() =>
                                void run(`${row.spu.id}-re`, () => api.setProductOnSale(row.spu.id, true), '商品已上架')
                              }
                            >
                              重新上架
                            </button>
                          ) : null}
                          <button
                            className="btn btn-quiet btn-sm"
                            onClick={() => navigate(`/products/${row.spu.id}`)}
                          >
                            编辑
                          </button>
                        </div>
                      </td>
                    </tr>
                    {isOpen ? (
                      <tr className="sku-expand-row">
                        <td />
                        <td colSpan={8}>
                          {row.spu.status === 'pending' ? (
                            <p className="tiny muted">审核中的商品不可编辑；审核通过后可维护报价并上架。</p>
                          ) : null}
                          {!boards[row.spu.id] ? (
                            <p className="tiny muted">正在加载 SKU 与报价…</p>
                          ) : (
                            <div className="sku-board">
                              {boards[row.spu.id].map((boardRow) => (
                                <div key={boardRow.sku.id} className="sku-board-row">
                                  <div className="sku-board-label">
                                    <strong>{boardRow.sku.label}</strong>
                                    <span className="tiny muted">SKU {boardRow.sku.id}</span>
                                  </div>
                                  <div className="sku-board-offers">
                                    {boardRow.offers.length ? (
                                      boardRow.offers.map((offer) => (
                                        <div key={offer.id} className={`mini-offer ${offer.isMine ? 'mine' : ''}`}>
                                          <span className="mini-offer-merchant">{offer.merchantName}</span>
                                          <span className="mini-offer-price">¥{money(offer.price)}</span>
                                          <span className="tiny muted">
                                            库存 {offer.stock} · 至 {dateOnly(offer.validTo)}
                                          </span>
                                          <StatusBadge kind="offer" status={offer.status} />
                                        </div>
                                      ))
                                    ) : (
                                      <span className="tiny muted">暂无报价</span>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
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
        <Empty
          icon="box"
          title="这个分组下还没有商品"
          text="添加灯具 SPU，填写规格与参数后提交审核；审核通过并提交有效报价即可上架。"
          action={
            <Link to="/products/new" className="btn btn-primary btn-sm" style={{ marginTop: 6 }}>
              添加商品
            </Link>
          }
        />
      )}
    </div>
  )
}
