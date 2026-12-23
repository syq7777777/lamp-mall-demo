import { useEffect, useState } from 'react'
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
          <p>管理顾客端和商家端首页轮播，并说明当前实际生效的展示规则。</p>
        </div>
        <button className="btn btn-primary" disabled={loading} onClick={() => void save()}>保存轮播图</button>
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
          <section className="panel">
            <h2 className="panel-title">商品价格</h2>
            <p className="tiny muted">顾客端只展示最终价格，商品详情、列表和到手价保持一致。</p>
          </section>
          <section className="panel">
            <h2 className="panel-title">客服微信</h2>
            <p className="tiny muted">商家的客服微信号和二维码在新增或编辑报价时填写。顾客联系客服时，读取当前所选报价的客服信息；没有填写时使用平台默认客服。</p>
          </section>
        </div>
      )}
    </div>
  )
}
