import { useEffect, useMemo, useState } from 'react'
import * as api from '../../api'
import type { MerchantOfferRow, MerchantProductRow } from '../../api'
import { Icon } from '../../components/Icon'
import { Empty, Loading, Note, StatusBadge } from '../../components/ui'
import { dateOnly, money } from '../../lib/format'
import { errorMessage, useApp } from '../../state/AppContext'

const defaultValidTo = () => {
  const d = new Date(Date.now() + 30 * 86400000)
  return d.toISOString().slice(0, 10)
}

interface EditState {
  mode: 'edit' | 'new'
  offerId?: string
  spuId: string
  skuId: string
  price: string
  stock: string
  validTo: string
}

export const MerchantOffers = () => {
  const { toast } = useApp()
  const [rows, setRows] = useState<MerchantOfferRow[]>([])
  const [products, setProducts] = useState<MerchantProductRow[]>([])
  const [loading, setLoading] = useState(true)
  const [edit, setEdit] = useState<EditState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [filter, setFilter] = useState<'all' | 'active' | 'pending'>('all')

  const load = () => {
    setLoading(true)
    Promise.all([api.listMerchantOffers(), api.listMerchantProducts()])
      .then(([offerRows, productRows]) => {
        setRows(offerRows)
        setProducts(productRows)
      })
      .catch((err) => toast(errorMessage(err), 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const sellableProducts = useMemo(
    () => products.filter((p) => ['approved', 'on_sale'].includes(p.spu.status)),
    [products],
  )

  const shown = rows.filter((row) => {
    if (filter === 'all') return true
    if (filter === 'active') return row.sellable
    return row.offer.status === 'pending'
  })

  const openEdit = (row: MerchantOfferRow) => {
    setError(null)
    setEdit({
      mode: 'edit',
      offerId: row.offer.id,
      spuId: row.offer.spuId,
      skuId: row.offer.skuId,
      price: String(row.offer.price),
      stock: String(row.offer.stock),
      validTo: row.offer.validTo.slice(0, 10),
    })
  }

  const openNew = () => {
    setError(null)
    const product = sellableProducts[0]
    setEdit({
      mode: 'new',
      spuId: product?.spu.id ?? '',
      skuId: product?.spu.skus[0]?.id ?? '',
      price: '',
      stock: '0',
      validTo: defaultValidTo(),
    })
  }

  const skusOfSpu = (spuId: string) =>
    products.find((p) => p.spu.id === spuId)?.spu.skus ?? []

  const submitEdit = async () => {
    if (!edit) return
    setBusy(true)
    setError(null)
    try {
      await api.upsertOffer({
        id: edit.offerId,
        spuId: edit.spuId,
        skuId: edit.skuId,
        price: Number(edit.price),
        stock: Number(edit.stock),
        validTo: edit.validTo,
      })
      toast('报价已保存为草稿，送审后可生效', 'success')
      setEdit(null)
      load()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const run = async (fn: () => Promise<unknown>, text: string) => {
    setBusy(true)
    try {
      await fn()
      toast(text, 'success')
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
          <h1>规格与报价</h1>
          <p>按 SKU 维护价格、库存与有效期；同一 SKU 同一时刻只保留一条生效报价。</p>
        </div>
        <button className="btn btn-primary" onClick={openNew} disabled={!sellableProducts.length}>
          <Icon name="plus" size={16} /> 新增报价
        </button>
      </header>

      <Note tone="gray" icon="info">
        顾客端只展示「生效中 + 未过期 + 有库存 + 商品已上架」的报价。报价需经平台审核，
        本作业由平台管理端审核报价，通过后在顾客端生效。
      </Note>

      <div className="tabs admin-tabs">
        {(
          [
            ['all', '全部报价'],
            ['active', '生效中'],
            ['pending', '待审核'],
          ] as const
        ).map(([key, label]) => (
          <button key={key} aria-selected={filter === key} onClick={() => setFilter(key)}>
            {label}
            <span className="tab-count">
              {key === 'all'
                ? rows.length
                : key === 'active'
                  ? rows.filter((r) => r.sellable).length
                  : rows.filter((r) => r.offer.status === 'pending').length}
            </span>
          </button>
        ))}
      </div>

      {loading ? (
        <Loading text="正在取报价" />
      ) : shown.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>商品</th>
                <th>SKU 规格</th>
                <th className="num">报价</th>
                <th className="num">库存</th>
                <th>有效期至</th>
                <th>状态</th>
                <th style={{ width: 230 }}>操作</th>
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
                  <td className="num">¥{money(row.offer.price)}</td>
                  <td className="num">{row.offer.stock}</td>
                  <td className="tiny muted nowrap">{dateOnly(row.offer.validTo)}</td>
                  <td>
                    <StatusBadge kind="offer" status={row.offer.status} />
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        className="btn btn-quiet btn-sm"
                        disabled={row.offer.status === 'pending'}
                        onClick={() => openEdit(row)}
                      >
                        编辑
                      </button>
                      {row.offer.status === 'draft' || row.offer.status === 'rejected' ? (
                        <button
                          className="btn btn-ghost btn-sm"
                          disabled={busy}
                          onClick={() =>
                            void run(() => api.submitOfferForReview(row.offer.id), '报价已提交审核')
                          }
                        >
                          送审
                        </button>
                      ) : null}
                      {row.offer.status === 'pending' ? (
                        <span className="tiny muted">等待平台审核</span>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty
          icon="tag"
          title="还没有报价记录"
          text="先创建商品并提交审核，审核通过后即可为每个 SKU 提交报价。"
          action={
            <button className="btn btn-primary btn-sm" style={{ marginTop: 6 }} onClick={openNew}>
              新增报价
            </button>
          }
        />
      )}

      {edit ? (
        <div className="overlay overlay-center" onClick={() => setEdit(null)} role="presentation">
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-head">
              <div className="sheet-title">{edit.mode === 'new' ? '新增报价' : '编辑报价'}</div>
              <button className="icon-btn" onClick={() => setEdit(null)} aria-label="关闭">
                <Icon name="close" size={20} />
              </button>
            </div>

            <div className="col">
              <div className="field">
                <label htmlFor="offer-spu">商品</label>
                <select
                  id="offer-spu"
                  className="select"
                  value={edit.spuId}
                  disabled={edit.mode === 'edit'}
                  onChange={(e) => {
                    const spuId = e.target.value
                    setEdit({ ...edit, spuId, skuId: skusOfSpu(spuId)[0]?.id ?? '' })
                  }}
                >
                  {sellableProducts.map((p) => (
                    <option key={p.spu.id} value={p.spu.id}>
                      {p.spu.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="offer-sku">SKU 规格</label>
                <select
                  id="offer-sku"
                  className="select"
                  value={edit.skuId}
                  disabled={edit.mode === 'edit'}
                  onChange={(e) => setEdit({ ...edit, skuId: e.target.value })}
                >
                  {skusOfSpu(edit.spuId).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="row">
                <div className="field" style={{ flex: 1 }}>
                  <label htmlFor="offer-price">报价金额（元）</label>
                  <input
                    id="offer-price"
                    className="input"
                    type="number"
                    value={edit.price}
                    onChange={(e) => setEdit({ ...edit, price: e.target.value })}
                  />
                </div>
                <div className="field" style={{ flex: 1 }}>
                  <label htmlFor="offer-stock">库存</label>
                  <input
                    id="offer-stock"
                    className="input"
                    type="number"
                    value={edit.stock}
                    onChange={(e) => setEdit({ ...edit, stock: e.target.value })}
                  />
                </div>
              </div>
              <div className="field">
                <label htmlFor="offer-valid">有效期至</label>
                <input
                  id="offer-valid"
                  className="input"
                  type="date"
                  value={edit.validTo}
                  onChange={(e) => setEdit({ ...edit, validTo: e.target.value })}
                />
              </div>
              {error ? <div className="field-error">{error}</div> : null}
              <button className="btn btn-primary btn-block" disabled={busy} onClick={() => void submitEdit()}>
                {busy ? '保存中…' : '保存草稿'}
              </button>
              <p className="tiny muted">
                保存后状态为「草稿」，需在列表中点「送审」；审核通过后才会被顾客看到。
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
