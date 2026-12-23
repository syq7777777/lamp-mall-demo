import { Fragment, useEffect, useMemo, useState, type ChangeEvent } from 'react'
import * as api from '../../api'
import type { AdminCatalogRow, SkuOfferBoardRow } from '../../api'
import type { Category, Merchant } from '../../types'
import { Icon } from '../../components/Icon'
import { Empty, Loading, Modal, StatusBadge } from '../../components/ui'
import { money, dateOnly } from '../../lib/format'
import { errorMessage, useApp } from '../../state/AppContext'

const SPACES = ['客厅', '卧室', '餐厅', '书房', '玄关', '其他']
const STYLES = ['现代简约', '轻奢', '中古', '北欧', '日式', '工业']
const mediaSrc = (src?: string) => src && src.indexOf('cloud://') === 0 ? `/api/media?fileId=${encodeURIComponent(src)}` : src
const emptySku = () => ({ key: Math.random().toString(36).slice(2), id: '', label: '', power: '', color: '', colorTemp: '', size: '', material: '', image: '', price: '', stock: '', unit: '件', offerId: '' })
const emptyForm = (categories: Category[], merchants: Merchant[]) => ({
  title: '', subtitle: '', brand: '', categoryId: categories[0]?.id || '', merchantId: merchants[0]?.id || '',
  space: '客厅', style: '现代简约', description: '', images: [] as string[], featuresText: '',
})

export const AdminCatalog = () => {
  const { toast } = useApp()
  const [rows, setRows] = useState<AdminCatalogRow[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [merchants, setMerchants] = useState<Merchant[]>([])
  const [loading, setLoading] = useState(true)
  const [keyword, setKeyword] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [boards, setBoards] = useState<Record<string, SkuOfferBoardRow[]>>({})
  const [modal, setModal] = useState<'add' | 'edit' | null>(null)
  const [editing, setEditing] = useState<AdminCatalogRow | null>(null)
  const [form, setForm] = useState(emptyForm([], []))
  const [skus, setSkus] = useState<ReturnType<typeof emptySku>[]>([emptySku()])
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)

  const load = async () => {
    setLoading(true)
    setBoards({})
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
    const kw = keyword.trim().toLowerCase()
    return rows
      .filter((r) => !kw || `${r.spu.id} ${r.spu.title} ${r.merchantName}`.toLowerCase().includes(kw))
      .sort((a, b) => (b.spu.sort || 0) - (a.spu.sort || 0) || b.spu.updatedAt.localeCompare(a.spu.updatedAt))
  }, [rows, keyword])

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
    setForm(emptyForm(categories, merchants))
    setSkus([emptySku()])
    setModal('add')
  }

  const openEdit = async (row: AdminCatalogRow) => {
    setEditing(row)
    setForm({
      title: row.spu.title,
      subtitle: row.spu.subtitle || '',
      brand: row.spu.brand || '',
      categoryId: row.spu.categoryId,
      merchantId: row.spu.merchantId,
      space: row.spu.space || '客厅',
      style: row.spu.style || '现代简约',
      description: row.spu.description || '',
      images: row.spu.images || [],
      featuresText: (row.spu.features || []).join('\n'),
    })
    setSkus((row.spu.skus || []).map((sku, index) => ({
      key: sku.id || String(index),
      id: sku.id || '',
      label: sku.label || '',
      power: sku.spec?.power || '',
      color: sku.spec?.color || '',
      colorTemp: sku.spec?.colorTemp || '',
      size: sku.spec?.size || '',
      material: sku.spec?.material || '',
      image: sku.image || '',
      price: '',
      stock: '',
      unit: '件',
      offerId: '',
    })))
    setModal('edit')
    let board = boards[row.spu.id]
    if (!board) {
      try {
        board = await api.getAdminOfferBoard(row.spu.id)
        setBoards((prev) => ({ ...prev, [row.spu.id]: board }))
      } catch (err) {
        toast(errorMessage(err), 'error')
        return
      }
    }
    const offersBySku: Record<string, SkuOfferBoardRow['offers'][number]> = {}
    for (const boardRow of board) {
      const offers = boardRow.offers || []
      const chosen = offers.find((offer) => offer.sellable) || offers[0]
      if (chosen) offersBySku[boardRow.sku.id] = chosen
    }
    setSkus((current) => current.map((sku) => {
      const offer = offersBySku[sku.id]
      if (!offer) return sku
      return {
        ...sku,
        offerId: offer.id,
        price: String(offer.price),
        stock: String(offer.stock),
        unit: offer.unit === '个' ? '个' : '件',
      }
    }))
  }

  const updateSku = (index: number, field: string, value: string) => {
    setSkus((current) => current.map((sku, i) => i === index ? { ...sku, [field]: value } : sku))
  }

  const uploadCloudFile = async (file: File): Promise<string> => {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result || ''))
      reader.onerror = () => reject(new Error('图片读取失败'))
      reader.readAsDataURL(file)
    })
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ dataUrl }),
    })
    const body = await res.json().catch(() => ({}))
    const fileID = body && body.data && body.data.fileID
    if (!res.ok || !fileID) throw new Error('图片上传失败，请重试')
    return fileID
  }

  const uploadProductImages = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || [])
    if (!files.length) return
    if (form.images.length >= 6) return toast('商品图片最多 6 张', 'error')
    setUploading(true)
    try {
      const uploaded: string[] = []
      for (const file of files.slice(0, Math.max(0, 6 - form.images.length))) uploaded.push(await uploadCloudFile(file))
      setForm((current) => ({ ...current, images: [...current.images, ...uploaded] }))
    } catch (e) {
      toast(errorMessage(e), 'error')
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  const uploadSkuImage = async (event: ChangeEvent<HTMLInputElement>, index: number) => {
    const file = event.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const fileID = await uploadCloudFile(file)
      setSkus((current) => current.map((sku, i) => i === index ? { ...sku, image: fileID } : sku))
    } catch (e) {
      toast(errorMessage(e), 'error')
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  const saveProduct = async () => {
    if (!form.title.trim()) return toast('请填写商品名称', 'error')
    if (!form.categoryId) return toast('请选择商品分类', 'error')
    if (!form.merchantId) return toast('请选择商家', 'error')
    if (!skus.length) return toast('至少添加一个规格', 'error')
    for (let i = 0; i < skus.length; i += 1) {
      const sku = skus[i]
      const name = sku.label.trim() || ('SKU ' + (i + 1))
      if (!(Number(sku.price) > 0)) return toast('请填写规格「' + name + '」的售价', 'error')
      if (!Number.isInteger(Number(sku.stock)) || Number(sku.stock) < 0) return toast('请填写规格「' + name + '」的正确库存', 'error')
    }
    setBusy(true)
    try {
      await api.adminSaveProduct({
        id: editing?.spu.id,
        title: form.title,
        subtitle: form.subtitle,
        brand: form.brand,
        categoryId: form.categoryId,
        merchantId: form.merchantId,
        space: form.space,
        style: form.style,
        description: form.description,
        features: form.featuresText.split('\n').map((x) => x.trim()).filter(Boolean),
        images: form.images,
        skus: skus.map((sku) => ({
          id: sku.id || undefined,
          label: sku.label,
          image: sku.image,
          offerId: sku.offerId || undefined,
          price: Number(sku.price),
          stock: Number(sku.stock),
          unit: sku.unit === '个' ? '个' as const : '件' as const,
          spec: { power: sku.power, color: sku.color, colorTemp: sku.colorTemp, size: sku.size, material: sku.material },
        })),
      })
      toast(editing ? '商品已更新' : '商品已添加', 'success')
      setModal(null)
      setExpanded(null)
      await load()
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
          <h1>商品管理</h1>
          <p>平台商品总览：全部商品一屏展示，可搜索、编辑、上下架；展开商品可查看每个 SKU 下所有商家报价。</p>
        </div>
        <button className="btn btn-ghost" onClick={() => void load()}>
          <Icon name="refresh" size={16} /> 刷新
        </button>
      </header>
      <div className="row" style={{ marginBottom: 14 }}>
        <input className="input" style={{ maxWidth: 320 }} placeholder="搜索商品名称 / 商品ID / 商家" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
      </div>


      <div className="row" style={{ marginBottom: 14, gap: 8, flexWrap: 'wrap' }}>
        <button className="btn btn-primary" onClick={openAdd}>
          <Icon name="plus" size={16} /> 添加商品
        </button>
      </div>

      {loading ? (
        <Loading text="正在读取商品" />
      ) : filtered.length ? (
        <div className="table-wrap">
          <table className="table product-table">
            <thead>
              <tr>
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
                        <button className="icon-btn" onClick={() => void toggleExpanded(row.spu.id)} aria-label="展开 SKU">
                          <Icon name="chevronDown" size={16} className={open ? 'rotated' : ''} />
                        </button>
                      </td>
                      <td className="tiny muted nowrap">{row.spu.id}</td>
                      <td>
                        <img className="thumb-sm" src={mediaSrc(row.spu.images[0])} alt={row.spu.title} />
                      </td>
                      <td>
                        <strong>{row.spu.title}</strong>
                        <div className="tiny muted">{row.merchantName}</div>
                      </td>
                      <td className="tiny muted nowrap">
                        {categories.find((c) => c.id === row.spu.categoryId)?.name || row.spu.categoryId}
                      </td>
                      <td className="num">{row.minPrice != null ? `¥${money(row.minPrice)} 起` : '未报价'}</td>
                      <td className="num">{row.spu.sales}</td>
                      <td className="num">{row.totalStock} {row.stockUnit}</td>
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
                            <button className={row.spu.status === 'on_sale' ? 'btn btn-ghost btn-sm' : 'btn btn-primary btn-sm'} onClick={() => void api.adminBulkSetOnSale([row.spu.id], row.spu.status !== 'on_sale').then(load)}>
                              {row.spu.status === 'on_sale' ? '下架' : '上架'}
                            </button>
                          ) : null}
                          <button className="btn btn-ghost btn-sm" onClick={() => openEdit(row)}>
                            编辑
                          </button>
                        </div>
                      </td>
                    </tr>
                    {open ? (
                      <tr>
                        <td colSpan={11}>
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
                                          库存 {offer.stock} {offer.unit === '个' ? '个' : '件'} · 至 {dateOnly(offer.validTo)}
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
            <div className="field"><label>副标题</label><input className="input" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} /></div>
            <div className="field"><label>品牌</label><input className="input" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} /></div>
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
              <div className="field" style={{ flex: 1 }}><label>空间</label><select className="input" value={form.space} onChange={(e) => setForm({ ...form, space: e.target.value })}>{SPACES.map((x) => <option key={x} value={x}>{x}</option>)}</select></div>
              <div className="field" style={{ flex: 1 }}><label>风格</label><select className="input" value={form.style} onChange={(e) => setForm({ ...form, style: e.target.value })}>{STYLES.map((x) => <option key={x} value={x}>{x}</option>)}</select></div>
            </div>
            <div className="field">
              <label>商品图片（最多 6 张）</label>
              {form.images.length ? <div className="row" style={{ gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                {form.images.map((src, index) => (
                  <div key={`${index}-${src.slice(-12)}`}>
                    <img src={mediaSrc(src)} alt="商品图片预览" style={{ width: 84, height: 64, objectFit: 'cover', borderRadius: 6 }} />
                    <button type="button" className="btn btn-quiet btn-sm" style={{ marginTop: 4 }} onClick={() => setForm((current) => ({ ...current, images: current.images.filter((_, i) => i !== index) }))}>删除</button>
                  </div>
                ))}
              </div> : <p className="tiny muted">还没有商品图片。</p>}
              <label className="btn btn-ghost btn-sm" style={{ width: 'fit-content', cursor: 'pointer' }}>
                {form.images.length ? '继续添加图片' : '添加商品图片'}
                <input type="file" accept="image/*" multiple disabled={uploading || form.images.length >= 6} onChange={(e) => void uploadProductImages(e)} style={{ display: 'none' }} />
              </label>
            </div>
            <div className="field"><label>商品描述</label><textarea className="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="材质、光效、适用场景" /></div>
            <div className="field"><label>卖点（每行一条）</label><textarea className="textarea" value={form.featuresText} onChange={(e) => setForm({ ...form, featuresText: e.target.value })} placeholder="铝旋压一体成型" /></div>
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>SKU 规格</strong>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSkus((current) => [...current, emptySku()])}>+ 新增 SKU</button>
            </div>
            {skus.map((sku, index) => (
              <div key={sku.key} className="panel" style={{ padding: 12 }}>
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>SKU {index + 1}</strong>
                  <button type="button" className="btn btn-quiet btn-sm" disabled={skus.length <= 1} onClick={() => setSkus((current) => current.filter((_, i) => i !== index))}>删除</button>
                </div>
                <div className="row" style={{ gap: 10, alignItems: 'flex-end' }}>
                  <div className="field" style={{ flex: 1 }}><label>售价（元）</label><input className="input" type="number" min="0.01" step="0.01" value={sku.price} onChange={(e) => updateSku(index, 'price', e.target.value)} placeholder="例如：699" /></div>
                  <div className="field" style={{ flex: 1 }}><label>库存</label><input className="input" type="number" min="0" step="1" value={sku.stock} onChange={(e) => updateSku(index, 'stock', e.target.value)} placeholder="例如：20" /></div>
                  <div className="field" style={{ width: 120 }}><label>库存单位</label><select className="input" value={sku.unit} onChange={(e) => updateSku(index, 'unit', e.target.value)}><option value="件">件</option><option value="个">个</option></select></div>
                </div>
                <div className="field"><label>规格名称</label><input className="input" value={sku.label} onChange={(e) => updateSku(index, 'label', e.target.value)} placeholder="12W · 3000K · Ø40cm · 铝合金" /></div>
                <div className="row" style={{ gap: 8 }}>
                  <div className="field" style={{ flex: 1 }}><label>颜色</label><input className="input" value={sku.color} onChange={(e) => updateSku(index, 'color', e.target.value)} placeholder="例如：黑色 / 暖光" /></div>
                  <div className="field" style={{ flex: 1 }}><label>功率</label><input className="input" value={sku.power} onChange={(e) => updateSku(index, 'power', e.target.value)} placeholder="12W" /></div>
                </div>
                <div className="row" style={{ gap: 8 }}>
                  <div className="field" style={{ flex: 1 }}><label>色温</label><input className="input" value={sku.colorTemp} onChange={(e) => updateSku(index, 'colorTemp', e.target.value)} placeholder="3000K" /></div>
                  <div className="field" style={{ flex: 1 }}><label>尺寸</label><input className="input" value={sku.size} onChange={(e) => updateSku(index, 'size', e.target.value)} placeholder="Ø40cm" /></div>
                </div>
                <div className="field"><label>材质</label><input className="input" value={sku.material} onChange={(e) => updateSku(index, 'material', e.target.value)} placeholder="铝合金" /></div>
                <div className="field">
                  <label>SKU 图片</label>
                  {sku.image ? <div className="row" style={{ gap: 8, alignItems: 'center' }}>
                    <img src={mediaSrc(sku.image)} alt="SKU 图片预览" style={{ width: 64, height: 48, objectFit: 'cover', borderRadius: 6 }} />
                    <button type="button" className="btn btn-quiet btn-sm" onClick={() => updateSku(index, 'image', '')}>删除图片</button>
                  </div> : null}
                  <label className="btn btn-ghost btn-sm" style={{ width: 'fit-content', cursor: 'pointer' }}>
                    {sku.image ? '更换图片' : '添加图片'}
                    <input type="file" accept="image/*" disabled={uploading} onChange={(e) => void uploadSkuImage(e, index)} style={{ display: 'none' }} />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </Modal>
      ) : null}


    </div>
  )
}
