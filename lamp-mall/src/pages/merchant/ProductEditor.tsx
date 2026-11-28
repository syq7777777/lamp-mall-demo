import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import * as api from '../../api'
import type { Spu } from '../../types'
import { Icon } from '../../components/Icon'
import { Loading, Note, StatusBadge } from '../../components/ui'
import { categories, colorTemps, powers, spaces, styles } from '../../data/seed'
import { fileToDataUrl } from '../../lib/imageUpload'
import { errorMessage, useApp } from '../../state/AppContext'

interface SkuForm {
  id?: string
  power: string
  colorTemp: string
  size: string
  material: string
}

const emptySku = (): SkuForm => ({ power: '', colorTemp: '3000K', size: '', material: '' })
const MAX_IMAGES = 6

export const MerchantProductEditor = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { toast } = useApp()
  const editing = Boolean(id)
  const [loading, setLoading] = useState(editing)
  const [spu, setSpu] = useState<Spu | null>(null)
  const [form, setForm] = useState({
    title: '',
    subtitle: '',
    categoryId: 'pendant',
    space: '客厅',
    style: '现代简约',
    description: '',
    features: '',
  })
  const [images, setImages] = useState<string[]>([])
  const [skus, setSkus] = useState<SkuForm[]>([emptySku()])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    if (!id) return
    api
      .getMerchantProduct(id)
      .then(({ spu: data }) => {
        setSpu(data)
        setForm({
          title: data.title,
          subtitle: data.subtitle,
          categoryId: data.categoryId,
          space: data.space,
          style: data.style,
          description: data.description,
          features: data.features.join('\n'),
        })
        setImages(data.images)
        setSkus(
          data.skus.map((s) => ({
            id: s.id,
            power: s.spec.power,
            colorTemp: s.spec.colorTemp,
            size: s.spec.size,
            material: s.spec.material,
          })),
        )
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false))
  }, [id])

  const locked = spu ? ['pending', 'on_sale'].includes(spu.status) : false
  const payload = useMemo(
    () => ({
      id,
      title: form.title,
      subtitle: form.subtitle,
      categoryId: form.categoryId,
      space: form.space,
      style: form.style,
      description: form.description,
      features: form.features.split('\n').map((f) => f.trim()).filter(Boolean),
      images,
      skus: skus.map((s) => ({
        id: s.id,
        power: s.power,
        colorTemp: s.colorTemp,
        size: s.size,
        material: s.material,
      })),
    }),
    [form, images, skus, id],
  )

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList?.length) return
    const remain = MAX_IMAGES - images.length
    if (remain <= 0) {
      toast(`最多上传 ${MAX_IMAGES} 张商品图片`, 'error')
      return
    }
    const files = Array.from(fileList).slice(0, remain)
    if (fileList.length > remain) toast(`本次只处理前 ${remain} 张，最多 ${MAX_IMAGES} 张`, 'info')
    setUploading(true)
    const next = [...images]
    for (const file of files) {
      try {
        next.push(await fileToDataUrl(file))
      } catch (err) {
        toast(errorMessage(err), 'error')
      }
    }
    setImages(next)
    setUploading(false)
  }

  const setCover = (index: number) => {
    setImages((list) => {
      if (index <= 0 || index >= list.length) return list
      const next = [...list]
      const [picked] = next.splice(index, 1)
      return [picked, ...next]
    })
  }

  const removeImage = (index: number) => {
    setImages((list) => list.filter((_, i) => i !== index))
  }

  const save = async (then?: (saved: Spu) => Promise<unknown>) => {
    setBusy(true)
    setError(null)
    try {
      const saved = await api.saveProductDraft(payload)
      setSpu(saved)
      setImages(saved.images)
      toast('已保存为草稿', 'success')
      if (then) await then(saved)
      if (!id) navigate(`/products/${saved.id}`, { replace: true })
      else {
        const fresh = await api.getMerchantProduct(saved.id)
        setSpu(fresh.spu)
      }
    } catch (err) {
      setError(errorMessage(err))
      toast(errorMessage(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Loading text="正在读取商品" />

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <h1>{editing ? '编辑商品' : '添加商品'}</h1>
          <p>灯具 SPU 主信息与 SKU 规格；提交审核后由平台审核，通过后才能提交报价并上架。</p>
        </div>
        <div className="row">
          {spu ? <StatusBadge kind="spu" status={spu.status} /> : null}
          <button className="btn btn-ghost" onClick={() => navigate('/products')}>
            返回列表
          </button>
        </div>
      </header>

      {spu?.reviewNote ? (
        <Note tone={spu.status === 'rejected' ? 'red' : 'gray'} icon="info">
          审核意见：{spu.reviewNote}
        </Note>
      ) : null}

      {locked ? (
        <Note tone="amber" icon="alert">
          {spu?.status === 'pending'
            ? '商品审核中，暂不能编辑；请等待平台审核结果，通过后可提交报价并上架。'
            : '商品已上架，请先在商品列表下架后再编辑。'}
        </Note>
      ) : null}

      <div className="editor-grid">
        <section className="panel">
          <h2 className="panel-title">商品信息</h2>
          <div className="form-grid">
            <div className="field span-2">
              <label htmlFor="title">商品名称</label>
              <input
                id="title"
                className="input"
                value={form.title}
                disabled={locked}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="例如：极简锥形吊灯 · 哑光黑"
              />
            </div>
            <div className="field span-2">
              <label htmlFor="subtitle">副标题</label>
              <input
                id="subtitle"
                className="input"
                value={form.subtitle}
                disabled={locked}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                placeholder="一句话说明尺寸、材质或适用场景"
              />
            </div>
            <div className="field">
              <label htmlFor="category">分类</label>
              <select
                id="category"
                className="select"
                value={form.categoryId}
                disabled={locked}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="space">适用空间</label>
              <select
                id="space"
                className="select"
                value={form.space}
                disabled={locked}
                onChange={(e) => setForm({ ...form, space: e.target.value })}
              >
                {spaces.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="style">风格</label>
              <select
                id="style"
                className="select"
                value={form.style}
                disabled={locked}
                onChange={(e) => setForm({ ...form, style: e.target.value })}
              >
                {styles.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="field span-2">
              <label>
                商品图片
                <span className="muted tiny" style={{ marginLeft: 8, fontWeight: 400 }}>
                  第一张为主图，最多 {MAX_IMAGES} 张
                </span>
              </label>

              {!locked ? (
                <label
                  className={`upload-box ${dragging ? 'dragging' : ''} ${uploading ? 'busy' : ''}`}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setDragging(true)
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault()
                    setDragging(false)
                    void handleFiles(e.dataTransfer.files)
                  }}
                >
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    hidden
                    onChange={(e) => {
                      void handleFiles(e.currentTarget.files)
                      e.currentTarget.value = ''
                    }}
                  />
                  <span className="upload-box-icon">
                    <Icon name={uploading ? 'refresh' : 'upload'} size={20} />
                  </span>
                  <span className="upload-box-text">
                    <strong>{uploading ? '正在处理图片…' : '点击上传，或把图片拖到这里'}</strong>
                    <em>支持 JPG / PNG / WebP，单张 ≤ 8MB；上传后会压缩到长边 1280px</em>
                  </span>
                </label>
              ) : null}

              {images.length ? (
                <div className="image-upload-grid">
                  {images.map((src, index) => (
                    <div key={`${index}-${src.slice(-24)}`} className={`upload-thumb ${index === 0 ? 'cover' : ''}`}>
                      <img src={src} alt={`商品图 ${index + 1}`} />
                      <span className="upload-thumb-tag">{index === 0 ? '主图' : `图 ${index + 1}`}</span>
                      {!locked ? (
                        <div className="upload-thumb-actions">
                          {index > 0 ? (
                            <button type="button" onClick={() => setCover(index)}>
                              设为主图
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className="upload-thumb-remove"
                            onClick={() => removeImage(index)}
                            aria-label="删除图片"
                          >
                            <Icon name="trash" size={13} />
                          </button>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="tiny muted">还没有上传图片，保存前至少需要 1 张。</p>
              )}
            </div>

            <div className="field span-2">
              <label htmlFor="description">商品说明</label>
              <textarea
                id="description"
                className="textarea"
                value={form.description}
                disabled={locked}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="描述光效、安装方式、适用场景等"
              />
            </div>
            <div className="field span-2">
              <label htmlFor="features">卖点（每行一条）</label>
              <textarea
                id="features"
                className="textarea"
                value={form.features}
                disabled={locked}
                onChange={(e) => setForm({ ...form, features: e.target.value })}
                placeholder={'铝旋压一体成型\n内壁漫反射，防眩光'}
              />
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-title-row">
            <h2 className="panel-title">SKU 规格</h2>
            <button
              className="btn btn-ghost btn-sm"
              disabled={locked}
              onClick={() => setSkus([...skus, emptySku()])}
            >
              <Icon name="plus" size={14} /> 添加 SKU
            </button>
          </div>
          <div className="sku-editor">
            {skus.map((s, i) => (
              <div key={i} className="sku-editor-row">
                <span className="sku-editor-index">#{i + 1}</span>
                <select
                  className="select"
                  value={s.power}
                  disabled={locked}
                  onChange={(e) => {
                    const next = [...skus]
                    next[i] = { ...s, power: e.target.value }
                    setSkus(next)
                  }}
                >
                  <option value="">功率</option>
                  {powers.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <select
                  className="select"
                  value={s.colorTemp}
                  disabled={locked}
                  onChange={(e) => {
                    const next = [...skus]
                    next[i] = { ...s, colorTemp: e.target.value }
                    setSkus(next)
                  }}
                >
                  {colorTemps.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  className="input"
                  value={s.size}
                  disabled={locked}
                  onChange={(e) => {
                    const next = [...skus]
                    next[i] = { ...s, size: e.target.value }
                    setSkus(next)
                  }}
                  placeholder="尺寸，如 Ø40cm"
                />
                <input
                  className="input"
                  value={s.material}
                  disabled={locked}
                  onChange={(e) => {
                    const next = [...skus]
                    next[i] = { ...s, material: e.target.value }
                    setSkus(next)
                  }}
                  placeholder="材质"
                />
                <button
                  className="icon-btn"
                  disabled={locked || skus.length === 1}
                  onClick={() => setSkus(skus.filter((_, idx) => idx !== i))}
                  aria-label="删除 SKU"
                >
                  <Icon name="trash" size={16} />
                </button>
              </div>
            ))}
          </div>
          <p className="tiny muted">
            SKU 是实际售卖的规格组合，报价按 SKU 维护；顾客端会按 SKU 展示各家商家的报价。
          </p>

          {error ? <div className="field-error">{error}</div> : null}

          {!locked ? (
            <div className="editor-actions">
              <button className="btn btn-ghost" disabled={busy} onClick={() => void save()}>
                {busy ? '保存中…' : '保存草稿'}
              </button>
              <button
                className="btn btn-primary"
                disabled={busy}
                onClick={() =>
                  void save(async (saved) => {
                    if (saved.status === 'pending') return
                    await api.submitProductForReview(saved.id)
                    toast('已提交审核', 'success')
                  })
                }
              >
                保存并提交审核
              </button>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  )
}
