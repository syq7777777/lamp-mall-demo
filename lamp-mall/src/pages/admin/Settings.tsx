import { useEffect, useState, type ChangeEvent } from 'react'
import * as api from '../../api'
import type { BannerItem, PlatformSettings } from '../../api'
import { errorMessage, useApp } from '../../state/AppContext'

const emptySettings: PlatformSettings = {
  customerBanners: [],
  merchantBanners: [],
  qrCodes: [],
  serviceWechatId: '',
  profitRate: 1.2,
}

export const AdminSettings = () => {
  const { toast } = useApp()
  const [settings, setSettings] = useState<PlatformSettings>(emptySettings)
  const [products, setProducts] = useState<api.AdminCatalogRow[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    setSettings(api.getPlatformSettings())
    Promise.all([
      api.listAdminCatalog().catch(() => []),
      fetch('/api/sync/pull/settings')
        .then((r) => r.json())
        .then((body) => body && body.data && body.data.find((item: any) => item.id === 'platform'))
        .catch(() => null),
    ])
      .then(([rows, remote]) => {
        setProducts((rows || []).filter((row) => row.spu.status === 'on_sale' && !row.spu.recycled))
        if (remote) {
          setSettings({
            customerBanners: remote.customerBanners || [],
            merchantBanners: remote.merchantBanners || [],
            qrCodes: remote.qrCodes || [],
            serviceWechatId: remote.serviceWechatId || '',
            profitRate: Number(remote.profitRate) || 1.2,
          })
        }
      })
      .finally(() => setLoading(false))
  }, [])

  const bannerBlock = (key: 'customerBanners' | 'merchantBanners', title: string) => {
    const list = settings[key]
    const addBanner = () => {
      if (list.length >= 6) return toast('轮播图最多 6 个商品', 'error')
      const used = new Set(list.map((item) => item.id))
      const product = products.find((row) => !used.has(row.spu.id))
      if (!product) return toast('没有更多可添加的在售商品', 'error')
      setSettings((current) => ({
        ...current,
        [key]: [...current[key], { id: product.spu.id, image: product.spu.images?.[0] || '', link: product.spu.title, cloudImage: '' }],
      }))
    }
    const pickProduct = (index: number, productId: string) => {
      const product = products.find((row) => row.spu.id === productId)
      if (!product) return
      if (list.some((item, itemIndex) => itemIndex !== index && item.id === productId)) {
        toast('该商品已经在轮播里了', 'error')
        return
      }
      setSettings((current) => ({
        ...current,
        [key]: current[key].map((item, itemIndex) => itemIndex === index ? {
          ...item,
          id: product.spu.id,
          image: product.spu.images?.[0] || '',
          link: product.spu.title,
          cloudImage: '',
        } : item),
      }))
    }
    return (
      <section className="panel">
        <div className="panel-title-row">
          <h2 className="panel-title">{title}</h2>
          <button className="btn btn-ghost btn-sm" disabled={loading} onClick={addBanner}>添加商品</button>
        </div>
        <p className="tiny muted">最多 6 个商品；没有配置时自动展示前 6 个在售商品。轮播项会绑定真实商品，点击直接进入商品详情。</p>
        {list.length ? list.map((item: BannerItem, index) => (
          <div key={`${item.id}-${index}`} className="row" style={{ gap: 8, marginTop: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <select className="input" style={{ flex: '1 1 360px' }} value={item.id} disabled={loading} onChange={(e) => pickProduct(index, e.target.value)}>
              <option value="">选择在售商品</option>
              {products.map((row) => (
                <option key={row.spu.id} value={row.spu.id}>{row.spu.title} · {row.merchantName}</option>
              ))}
            </select>
            {item.image ? <img src={item.image} alt="轮播图商品预览" style={{ width: 72, height: 48, objectFit: 'cover', borderRadius: 6 }} /> : null}
            <button className="btn btn-quiet btn-sm" onClick={() => setSettings((current) => ({ ...current, [key]: current[key].filter((_, itemIndex) => itemIndex !== index) }))}>删除</button>
          </div>
        )) : <p className="tiny muted">暂无自定义轮播，当前自动展示前 6 个在售商品。</p>}
      </section>
    )
  }

  const uploadQr = async (event: ChangeEvent<HTMLInputElement>, id: string) => {
    const file = event.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result || ''))
        reader.onerror = () => reject(new Error('图片读取失败'))
        reader.readAsDataURL(file)
      })
      let image = dataUrl
      let cloudImage = ''
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      })
      const body = await res.json().catch(() => ({}))
      if (res.ok && body?.data?.fileID) {
        cloudImage = body.data.fileID
        image = `/api/media?fileId=${encodeURIComponent(cloudImage)}`
      }
      setSettings((current) => ({
        ...current,
        qrCodes: (current.qrCodes || []).map((item) => item.id === id ? { ...item, image, cloudImage } : item),
      }))
    } catch (e) {
      toast(errorMessage(e), 'error')
    } finally {
      setUploading(false)
    }
  }

  const qrBlock = () => {
    const list = settings.qrCodes || []
    const addQr = () => {
      if (list.length >= 6) return toast('客服二维码最多 6 个', 'error')
      setSettings((current) => ({ ...current, qrCodes: [...(current.qrCodes || []), { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, image: '', name: '', wechatId: '' }] }))
    }
    return (
      <section className="panel">
        <div className="panel-title-row">
          <h2 className="panel-title">客服微信（平台兜底）</h2>
          <button className="btn btn-ghost btn-sm" disabled={uploading} onClick={addQr}>添加客服二维码</button>
        </div>
        <p className="tiny muted">这里配置平台兜底客服。商家客服微信号和二维码在报价中维护；顾客联系时优先读取当前报价的商家客服，没有填写时才使用这里的配置。</p>
        <div className="field" style={{ marginTop: 12 }}>
          <label>平台客服微信号（复制用）</label>
          <input className="input" value={settings.serviceWechatId || ''} onChange={(e) => setSettings((current) => ({ ...current, serviceWechatId: e.target.value }))} placeholder="例如：LUMINA_service" />
        </div>
        {list.length ? list.map((q, index) => (
          <div key={q.id} className="row" style={{ gap: 8, marginTop: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <input className="input" style={{ flex: '1 1 180px' }} placeholder={`第 ${index + 1} 个客服名称`} value={q.name} onChange={(e) => setSettings((current) => ({ ...current, qrCodes: (current.qrCodes || []).map((x) => x.id === q.id ? { ...x, name: e.target.value } : x) }))} />
            <input className="input" style={{ flex: '1 1 180px' }} placeholder="客服微信号" value={q.wechatId || ''} onChange={(e) => setSettings((current) => ({ ...current, qrCodes: (current.qrCodes || []).map((x) => x.id === q.id ? { ...x, wechatId: e.target.value } : x) }))} />
            <input className="input" style={{ flex: '1 1 240px' }} placeholder="客服二维码图片地址" value={q.image} onChange={(e) => setSettings((current) => ({ ...current, qrCodes: (current.qrCodes || []).map((x) => x.id === q.id ? { ...x, image: e.target.value } : x) }))} />
            {q.image ? <img src={q.image} alt="客服二维码预览" style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 6 }} /> : null}
            <input type="file" accept="image/*" disabled={uploading} onChange={(e) => void uploadQr(e, q.id)} />
            <button className="btn btn-quiet btn-sm" onClick={() => setSettings((current) => ({ ...current, qrCodes: (current.qrCodes || []).filter((x) => x.id !== q.id) }))}>删除</button>
          </div>
        )) : <p className="tiny muted">还没有平台兜底客服二维码。</p>}
      </section>
    )
  }

  const save = async () => {
    for (const key of ['customerBanners', 'merchantBanners'] as const) {
      const list = settings[key]
      if (list.some((item) => !item.id || !item.image)) {
        toast('请为每个轮播项选择在售商品', 'error')
        return
      }
      const ids = list.map((item) => item.id)
      if (new Set(ids).size !== ids.length) {
        toast('同一个商品不能重复添加', 'error')
        return
      }
    }
    try {
      setSettings(await api.savePlatformSettings(settings))
      toast('轮播图已保存', 'success')
    } catch (e) {
      toast(errorMessage(e), 'error')
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <h1>展示规则</h1>
          <p>管理顾客端和商家端首页轮播，并配置平台兜底客服微信。</p>
        </div>
        <button className="btn btn-primary" disabled={loading || uploading} onClick={() => void save()}>{uploading ? '图片上传中…' : '保存设置'}</button>
      </header>
      {loading ? <div className="loading-block">正在读取展示设置…</div> : (
        <div className="col" style={{ gap: 16 }}>
          {bannerBlock('customerBanners', '顾客端轮播图')}
          {bannerBlock('merchantBanners', '商家端轮播图')}
          <section className="panel">
            <h2 className="panel-title">利润率</h2>
            <p className="tiny muted">顾客端最终价格 = 最低有效商家报价 × 利润率；商家端只展示自己的原始报价，不会看到利润率后的最终价。</p>
            <input
              className="input"
              type="number"
              step="0.01"
              min="0.01"
              value={settings.profitRate}
              onChange={(e) => setSettings((current) => ({ ...current, profitRate: Number(e.target.value) }))}
            />
          </section>
          {qrBlock()}
        </div>
      )}
    </div>
  )
}
