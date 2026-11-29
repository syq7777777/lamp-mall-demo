import { useEffect, useState, type ChangeEvent } from 'react'
import * as api from '../../api'
import type { BannerItem, PlatformSettings, QrCodeItem } from '../../api'
import { Icon } from '../../components/Icon'
import { errorMessage, useApp } from '../../state/AppContext'

const uid = () => Math.random().toString(36).slice(2, 8)

export const AdminSettings = () => {
  const { toast } = useApp()
  const [settings, setSettings] = useState<PlatformSettings>({ customerBanners: [], merchantBanners: [], qrCodes: [], profitRate: 1.2 })
  const [uploading, setUploading] = useState(false)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    setSettings(api.getPlatformSettings())
    fetch('/api/sync/pull/settings')
      .then((r) => r.json())
      .then((body) => {
        const remote = body && body.data && body.data.find((item: any) => item.id === 'platform')
        if (remote) {
          setSettings({
            customerBanners: remote.customerBanners || [],
            merchantBanners: remote.merchantBanners || [],
            qrCodes: remote.qrCodes || [],
            profitRate: Number(remote.profitRate) || 1.2,
          })
        }
      })
      .catch(() => {})
  }, [])

  const save = async () => {
    if (uploading) {
      toast('图片还在上传，请稍候再保存', 'error')
      return
    }
    setFormError('')
    try {
      setSettings(await api.savePlatformSettings(settings))
      toast('设置已保存', 'success')
    } catch (e) {
      const message = errorMessage(e)
      setFormError(message)
      toast(message, 'error')
    }
  }

  const uploadImage = (event: ChangeEvent<HTMLInputElement>, type: 'banner' | 'qr', key: string, id: string) => {
    const file = event.target.files && event.target.files[0]
    if (!file) return
    const apply = async (dataUrl: string) => {
      let image = dataUrl
      let cloudImage = ''
      setUploading(true)
      try {
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ dataUrl }),
        })
        const body = await res.json().catch(() => ({}))
        if (res.ok && body.data && body.data.fileID) {
          cloudImage = body.data.fileID
          image = `/api/media?fileId=${encodeURIComponent(cloudImage)}`
        }
      } catch {
        // 保持 data URL 兜底
      }
      setSettings((current) => {
        if (type === 'banner') {
          return { ...current, [key]: (current as any)[key].map((item: BannerItem) => item.id === id ? { ...item, image, cloudImage: cloudImage || item.cloudImage } : item) }
        }
        return { ...current, qrCodes: current.qrCodes.map((item) => item.id === id ? { ...item, image, cloudImage: cloudImage || item.cloudImage } : item) }
      })
      setUploading(false)
    }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const max = 900
        const scale = Math.min(1, max / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(img.width * scale))
        canvas.height = Math.max(1, Math.round(img.height * scale))
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          apply(String(reader.result || ''))
          return
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        apply(canvas.toDataURL('image/jpeg', 0.82))
      }
      img.onerror = () => apply(String(reader.result || ''))
      img.src = String(reader.result || '')
    }
    reader.readAsDataURL(file)
  }

  const bannerBlock = (key: 'customerBanners' | 'merchantBanners', title: string) => (
    <section className="panel">
      <div className="panel-title-row"><h2 className="panel-title">{title}</h2><button className="btn btn-ghost btn-sm" onClick={() => setSettings((s) => ({ ...s, [key]: [...s[key], { id: uid(), image: '', link: '' }] }))}>添加</button></div>
      {settings[key].length ? settings[key].map((b: BannerItem, i) => (
        <div key={b.id} className="row" style={{ gap: 8, marginTop: 10 }}>
          <input className="input" placeholder={`第 ${i + 1} 张图片地址`} value={b.image} onChange={(e) => setSettings((s) => ({ ...s, [key]: s[key].map((x) => x.id === b.id ? { ...x, image: e.target.value } : x) }))} />
          {b.image ? <img src={b.image} alt="轮播图预览" style={{ width: 72, height: 48, objectFit: 'cover', borderRadius: 6 }} /> : null}
          <input type="file" accept="image/*" onChange={(e) => uploadImage(e, 'banner', key, b.id)} />
          <input className="input" placeholder="跳转链接（可空）" value={b.link} onChange={(e) => setSettings((s) => ({ ...s, [key]: s[key].map((x) => x.id === b.id ? { ...x, link: e.target.value } : x) }))} />
          <button className="icon-btn" onClick={() => setSettings((s) => ({ ...s, [key]: s[key].filter((x) => x.id !== b.id) }))}><Icon name="close" size={16} /></button>
        </div>
      )) : <p className="tiny muted">还没有轮播图，最多 6 张。</p>}
    </section>
  )

  return (
    <div className="admin-page">
      <header className="admin-head"><div><h1>轮播图与客服二维码</h1><p>客户端/商家端轮播图各 1-6 张；微信客服二维码 1-6 个，二维码和客服名称必须成对。</p>{formError ? <p className="tiny" style={{ color: 'var(--red-600, #b42318)' }}>{formError}</p> : null}</div><button className="btn btn-primary" disabled={uploading} onClick={() => void save()}>{uploading ? '图片上传中…' : '保存设置'}</button></header>
      <div className="col" style={{ gap: 16 }}>
        <section className="panel">
          <h2 className="panel-title">利润率</h2>
          <p className="tiny muted">客户端价格 = 初始发布价 × 利润率。</p>
          <input className="input" type="number" step="0.01" value={settings.profitRate} onChange={(e) => setSettings({ ...settings, profitRate: Number(e.target.value) })} />
        </section>
        {bannerBlock('customerBanners', '客户端轮播图')}
        {bannerBlock('merchantBanners', '商家端轮播图')}
        <section className="panel">
          <div className="panel-title-row"><h2 className="panel-title">微信客服二维码</h2><button className="btn btn-ghost btn-sm" onClick={() => setSettings((s) => ({ ...s, qrCodes: [...s.qrCodes, { id: uid(), image: '', name: '' }] }))}>添加</button></div>
          <input className="input" placeholder="客服微信号（客户端复制用）" value={settings.serviceWechatId || ''} onChange={(e) => setSettings((s) => ({ ...s, serviceWechatId: e.target.value }))} />
          {settings.qrCodes.length ? settings.qrCodes.map((q: QrCodeItem, i) => (
            <div key={q.id} className="row" style={{ gap: 8, marginTop: 10 }}>
              <input className="input" placeholder={`第 ${i + 1} 个二维码地址`} value={q.image} onChange={(e) => setSettings((s) => ({ ...s, qrCodes: s.qrCodes.map((x) => x.id === q.id ? { ...x, image: e.target.value } : x) }))} />
              {q.image ? <img src={q.image} alt="二维码预览" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 6 }} /> : null}
              <input type="file" accept="image/*" onChange={(e) => uploadImage(e, 'qr', 'qrCodes', q.id)} />
              <input className="input" placeholder="客服名称" value={q.name} onChange={(e) => setSettings((s) => ({ ...s, qrCodes: s.qrCodes.map((x) => x.id === q.id ? { ...x, name: e.target.value } : x) }))} />
              <input className="input" placeholder="客服微信号" value={q.wechatId || ''} onChange={(e) => setSettings((s) => ({ ...s, qrCodes: s.qrCodes.map((x) => x.id === q.id ? { ...x, wechatId: e.target.value } : x) }))} />
              <button className="icon-btn" onClick={() => setSettings((s) => ({ ...s, qrCodes: s.qrCodes.filter((x) => x.id !== q.id) }))}><Icon name="close" size={16} /></button>
            </div>
          )) : <p className="tiny muted">至少保留一个二维码喵。</p>}
        </section>
      </div>
    </div>
  )
}
