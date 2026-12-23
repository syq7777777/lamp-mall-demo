const api = require('../../utils/api')
const navTitle = require('../../utils/nav-title')
const fmt = require('../../utils/format')
const { localizeSpu, localizeSkuLabel, localizeMaterial } = require('../../utils/content-i18n')

const colorKey = (temp) => String(temp || '').toUpperCase().replace(/\s+/g, '') || 'default'
const colorLabel = (temp, lang) => {
  const key = colorKey(temp)
  const zh = { '2700K': '暖光 2700K', '3000K': '暖白光 3000K', '3500K': '中性光 3500K', '4000K': '自然白光 4000K' }
  const en = { '2700K': 'Warm 2700K', '3000K': 'Warm white 3000K', '3500K': 'Neutral 3500K', '4000K': 'Natural 4000K' }
  return (lang === 'en' ? en : zh)[key] || temp || (lang === 'en' ? 'Default' : '默认')
}
const colorValue = (spec) => String((spec && (spec.color || spec.colorTemp)) || '')
const colorDot = (temp) => ({
  '2700K': '#ffb35c',
  '3000K': '#ffd08a',
  '3500K': '#f2e3c6',
  '4000K': '#dbe8ff',
}[colorKey(temp)] || '#d6cec1')

Page({
  data: {
    id: '',
    merchantName: '',
    loading: true,
    product: null,
    soldOut: false,
    skus: [],
    skuIndex: 0,
    colors: [],
    colorIndex: 0,
    offers: [],
    offerIndex: 0,
    ratingText: '—',
    reviewCount: 0,
    shownReviews: [],
    logged: false,
    lang: 'zh',
    platformPriceText: '',
  },

  onLoad(options) {
    let id = options.id || ''
    if (!id && options.scene) {
      const scene = decodeURIComponent(options.scene)
      const matched = /(?:^|&)id=([^&]+)/.exec(scene)
      id = matched ? matched[1] : scene
    }
    this.setData({ id, lang: wx.getStorageSync('lumina.lang') || 'zh' })
    if (wx.hideShareMenu) wx.hideShareMenu({ menus: ['shareAppMessage', 'shareTimeline'] })
    this.load()
  },

  onShow() {
    navTitle.apply(wx.getStorageSync('lumina.lang') || 'zh')
    const lang = wx.getStorageSync('lumina.lang') || 'zh'
    const changed = lang !== this.data.lang
    this.setData({ logged: !!api.currentUser(), lang }, () => {
      if (changed) this.load()
    })
  },

  async load() {
    try {
      const data = await api.getProduct(this.data.id)
      let settings = null
      try {
        settings = await api.getSettings()
      } catch (e) {
        settings = null
      }
      const rate = Number(settings && settings.profitRate) || 1.2
      const initial = Number(data.spu.initialPrice) || 0
      const platformPriceText = initial > 0 ? fmt.money(initial * rate) : ''
      const skus = data.skus.map((s, index) =>
        Object.assign({}, s, {
          idx: index,
          labelText: localizeSkuLabel(s.sku.label, this.data.lang),
          materialText: localizeMaterial(s.sku.spec && s.sku.spec.material, this.data.lang),
          minPriceText: fmt.money(s.minPrice * rate),
          maxPriceText: fmt.money(s.maxPrice * rate),
          offers: s.offers.map((o) =>
            Object.assign({}, o, { priceText: fmt.money(o.price * rate), validToText: fmt.dateOnly(o.validTo) }),
          ),
        }),
      )
      await this.resolveSkuImages(skus)
      for (const entry of skus) {
        for (const offer of (entry.offers || [])) {
          offer.serviceQrUrl = await this.resolveQrUrl(offer.serviceQrImage)
        }
      }
      const colors = []
      const seenColors = {}
      skus.forEach((entry) => {
        const spec = entry.sku && entry.sku.spec
        const temp = colorValue(spec)
        const key = colorKey(temp)
        if (seenColors[key]) return
        seenColors[key] = true
        colors.push({ key, temp, label: (spec && spec.color) || colorLabel(temp, this.data.lang), dot: colorDot(temp) })
      })
      const reviews = (data.reviews || []).map((r) =>
        Object.assign({}, r, {
          stars: '★★★★★'.slice(0, r.rating) + '☆☆☆☆☆'.slice(0, 5 - r.rating),
          images: r.images || [],
          videos: r.videos || [],
        }),
      )
      await this.resolveMedia(reviews)
      const reviewCount = reviews.length
      if (!skus.length) {
        this.setData({ loading: false, product: null, soldOut: true })
        return
      }
      const spaceMap = { 客厅: 'Living room', 卧室: 'Bedroom', 餐厅: 'Dining room', 书房: 'Study', 玄关: 'Entryway', 户外: 'Outdoor' }
      const styleMap = { 现代简约: 'Modern minimal', 轻奢: 'Light luxury', 北欧: 'Nordic', 日式: 'Japanese', 工业风: 'Industrial' }
      const localizedSpu = localizeSpu(data.spu, this.data.lang)
      await this.resolveServiceQr(localizedSpu)
      this.setData({
        product: Object.assign({}, localizedSpu, {
          reviews,
          spaceText: this.data.lang === 'en' ? (spaceMap[data.spu.space] || data.spu.space) : data.spu.space,
          styleText: this.data.lang === 'en' ? (styleMap[data.spu.style] || data.spu.style) : data.spu.style,
        }),
        skus,
        colors,
        ratingText: data.rating ? data.rating.toFixed(1) : '—',
        reviewCount,
        shownReviews: reviews.slice(0, 3),
        platformPriceText,
        serviceQrUrl: localizedSpu.serviceQrUrl || '',
        merchantName: (data.merchant && (data.merchant.brand || data.merchant.name)) || '',
        loading: false,
      })
      this.syncSku(0)
    } catch (e) {
      this.setData({ loading: false })
      wx.showToast({ title: this.data.lang === 'en' ? 'Failed to load product' : (e.message || '加载失败'), icon: 'none' })
    }
  },

  async resolveQrUrl(src) {
    if (!src) return ''
    if (src.indexOf('cloud://') === 0 && wx.cloud && wx.cloud.getTempFileURL) {
      try {
        const res = await wx.cloud.getTempFileURL({ fileList: [src] })
        const first = res.fileList && res.fileList[0]
        if (first && first.tempFileURL) return first.tempFileURL
      } catch (e) {
        return src
      }
    }
    return src
  },

  async resolveServiceQr(product) {
    if (!product.serviceQrImage) return
    product.serviceQrUrl = await this.resolveQrUrl(product.serviceQrImage)
  },

  async resolveSkuImages(skus) {
    if (!wx.cloud || !wx.cloud.getTempFileURL) return
    const fileList = []
    const collect = (src) => {
      if (src && src.indexOf('cloud://') === 0 && fileList.indexOf(src) < 0) fileList.push(src)
    }
    skus.forEach((entry) => {
      collect(entry.sku && entry.sku.image)
      ;(entry.offers || []).forEach((offer) => collect(offer.image))
    })
    if (!fileList.length) return
    try {
      const res = await wx.cloud.getTempFileURL({ fileList })
      const map = {}
      ;(res.fileList || []).forEach((f) => { if (f.fileID && f.tempFileURL) map[f.fileID] = f.tempFileURL })
      skus.forEach((entry) => {
        if (entry.sku && map[entry.sku.image]) entry.sku.image = map[entry.sku.image]
        ;(entry.offers || []).forEach((offer) => {
          if (map[offer.image]) offer.image = map[offer.image]
        })
      })
    } catch (e) {
      // 保留云文件 ID
    }
  },

  async resolveMedia(reviews) {    if (!wx.cloud || !wx.cloud.getTempFileURL) return
    const fileList = []
    reviews.forEach((r) => {
      ;[...(r.images || []), ...(r.videos || []), ...((r.followUp && r.followUp.images) || []), ...((r.followUp && r.followUp.videos) || [])].forEach((src) => {
        if (src && src.indexOf('cloud://') === 0 && fileList.indexOf(src) < 0) fileList.push(src)
      })
    })
    if (!fileList.length) return
    try {
      const res = await wx.cloud.getTempFileURL({ fileList })
      const map = {}
      ;(res.fileList || []).forEach((f) => { if (f.fileID && f.tempFileURL) map[f.fileID] = f.tempFileURL })
      reviews.forEach((r) => {
        r.images = (r.images || []).map((src) => map[src] || src)
        r.videos = (r.videos || []).map((src) => map[src] || src)
        if (r.followUp) {
          r.followUp.images = (r.followUp.images || []).map((src) => map[src] || src)
          r.followUp.videos = (r.followUp.videos || []).map((src) => map[src] || src)
        }
      })
    } catch (e) {
      /* 保持原 fileID */
    }
  },

  syncSku(index) {
    const sku = this.data.skus[index]
    if (!sku) return
    const temp = colorValue(sku.sku && sku.sku.spec)
    const colorIndex = Math.max(0, this.data.colors.findIndex((item) => item.key === colorKey(temp)))
    this.setData({
      skuIndex: index,
      colorIndex,
      offers: sku.offers,
      offerIndex: 0,
    })
  },

  pickColor(e) {
    const color = this.data.colors[Number(e.currentTarget.dataset.index)]
    if (!color) return
    const skuIndex = this.data.skus.findIndex((entry) => colorKey(colorValue(entry.sku && entry.sku.spec)) === color.key)
    this.syncSku(skuIndex < 0 ? 0 : skuIndex)
  },

  pickSku(e) {
    this.syncSku(Number(e.currentTarget.dataset.index))
  },

  pickOffer(e) {
    this.setData({ offerIndex: Number(e.currentTarget.dataset.index) })
  },

  goAllReviews() {
    wx.navigateTo({ url: '/pages/product-reviews/product-reviews?id=' + encodeURIComponent(this.data.id) })
  },

  async localPreviewUrls(urls) {
    const fs = wx.getFileSystemManager()
    const map = {}
    await Promise.all((urls || []).filter((u) => u && u.indexOf('/') === 0 && u.indexOf('//') !== 0).map((src) => new Promise((resolve) => {
      fs.readFile({
        filePath: src,
        success: (res) => {
          const extMatch = src.match(/\.([a-zA-Z0-9]+)$/)
          const ext = extMatch ? extMatch[1] : 'jpg'
          const target = wx.env.USER_DATA_PATH + '/preview-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6) + '.' + ext
          fs.writeFile({
            filePath: target,
            data: res.data,
            success: () => { map[src] = target; resolve() },
            fail: () => resolve(),
          })
        },
        fail: () => resolve(),
      })
    })))
    return (urls || []).map((u) => map[u] || u)
  },

  async previewImage(e) {
    const src = e.currentTarget.dataset.src
    const urls = this.data.product.imageUrls
    const previewUrls = await this.localPreviewUrls(urls)
    const current = previewUrls[urls.indexOf(src)] || previewUrls[0] || src
    wx.previewImage({ current, urls: previewUrls })
  },

  async previewSkuImage() {
    const sku = this.data.skus[this.data.skuIndex]
    const src = sku && sku.sku && sku.sku.image
    if (!src) return
    const urls = await this.localPreviewUrls([src])
    wx.previewImage({ current: urls[0], urls })
  },

  async previewOfferImage(e) {
    const src = e.currentTarget.dataset.src
    if (!src) return
    const urls = await this.localPreviewUrls([src])
    wx.previewImage({ current: urls[0], urls })
  },

  previewReviewImage(e) {
    const src = e.currentTarget.dataset.src
    const urls = (this.data.product && this.data.product.reviews || []).reduce((all, r) => all.concat(r.images || []).concat((r.followUp && r.followUp.images) || []), [])
    if (src) wx.previewImage({ current: src, urls: urls.length ? urls : [src] })
  },

  previewReviewSet(e) {
    const review = (this.data.product && this.data.product.reviews || [])[Number(e.currentTarget.dataset.index)]
    const urls = (review && review.images || []).concat((review && review.followUp && review.followUp.images) || [])
    if (urls.length) wx.previewImage({ current: urls[0], urls })
  },

  goImage() {
    wx.switchTab({ url: '/pages/image-search/image-search' })
  },

  goContact() {
    const product = this.data.product || {}
    const offer = this.data.offers[this.data.offerIndex] || {}
    const wechatId = offer.serviceWechatId || product.serviceWechatId || ''
    const qrUrl = offer.serviceQrUrl || product.serviceQrUrl || ''
    const query = []
    if (product.id) query.push('spuId=' + encodeURIComponent(product.id))
    if (wechatId) query.push('wechatId=' + encodeURIComponent(wechatId))
    const merchantName = this.data.merchantName || product.brand || ''
    if (qrUrl) query.push('qr=' + encodeURIComponent(qrUrl))
    if (merchantName) query.push('merchant=' + encodeURIComponent(merchantName))
    wx.navigateTo({ url: '/pages/contact/contact' + (query.length ? '?' + query.join('&') : '') })
  },

  shareProductImage(reason) {
    const product = this.data.product || {}
    const src = product.imageUrls && product.imageUrls[0]
    wx.hideLoading()
    if (!src) {
      wx.showToast({ title: this.data.lang === 'en' ? 'No image to share' : '没有可分享的图片', icon: 'none' })
      return
    }
    const preview = () => wx.previewImage({ current: src, urls: [src] })
    if (wx.showShareImageMenu) {
      wx.showShareImageMenu({
        path: src,
        fail: preview,
      })
    } else {
      preview()
    }
  },

  async makePoster() {
    const product = this.data.product
    if (!product) return
    wx.showLoading({ title: this.data.lang === 'en' ? 'Generating…' : '生成中…' })
    wx.createSelectorQuery()
      .select('#posterCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        const canvas = res && res[0] && res[0].node
        if (!canvas) {
          this.shareProductImage('no-canvas')
          return
        }
        const W = 600
        const H = 860
        canvas.width = W
        canvas.height = H
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = '#faf8f4'
        ctx.fillRect(0, 0, W, H)
        const img = canvas.createImage()
        img.onload = async () => {
          const iw = img.width || 1
          const ih = img.height || 1
          const scale = Math.min(560 / iw, 520 / ih)
          const dw = iw * scale
          const dh = ih * scale
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, W, 560)
          ctx.drawImage(img, (W - dw) / 2, (600 - dh) / 2 - 20, dw, dh)
          ctx.fillStyle = '#17191f'
          ctx.font = 'bold 34px sans-serif'
          const title = String(product.title || '')
          const lines = []
          let line = ''
          for (const ch of title) {
            if (ctx.measureText(line + ch).width > 520) { lines.push(line); line = ch } else line += ch
            if (lines.length >= 2) break
          }
          if (line && lines.length < 2) lines.push(line)
          lines.forEach((text, i) => ctx.fillText(text, 32, 610 + i * 42))
          ctx.fillStyle = '#c47c22'
          ctx.font = 'bold 44px sans-serif'
          const selectedOffer = this.data.offers[this.data.offerIndex]
          ctx.fillText('¥' + ((selectedOffer && selectedOffer.priceText) || this.data.skus[this.data.skuIndex].minPriceText || ''), 32, 710)
          ctx.fillStyle = '#8f8478'
          ctx.font = '22px sans-serif'
          ctx.fillText(this.data.lang === 'en' ? 'LUMINA Lighting Mall' : '灯具商城 · 品质灯具精选', 32, 775)
          ctx.fillStyle = '#8f8478'
          ctx.font = '20px sans-serif'
          ctx.fillText(this.data.lang === 'en' ? 'Save this image and search in the LUMINA mini program' : '可保存图片后在灯具商城小程序中搜索', 32, 820)
          wx.canvasToTempFilePath({
            canvas,
            canvasId: 'posterCanvas',
            success: (file) => {
              wx.hideLoading()
              const savePoster = () => {
                wx.saveImageToPhotosAlbum({
                  filePath: file.tempFilePath,
                  success: () => wx.showToast({ title: this.data.lang === 'en' ? 'Saved to album' : '已保存到相册，可从相册分享', icon: 'none' }),
                  fail: () => wx.previewImage({ urls: [file.tempFilePath] }),
                })
              }
              if (wx.showShareImageMenu) {
                wx.showShareImageMenu({
                  path: file.tempFilePath,
                  fail: () => {
                    if (wx.shareFileMessage) {
                      wx.shareFileMessage({ filePath: file.tempFilePath, fileName: 'lamp-poster.jpg', fail: savePoster })
                    } else {
                      savePoster()
                    }
                  },
                })
              } else if (wx.shareFileMessage) {
                wx.shareFileMessage({ filePath: file.tempFilePath, fileName: 'lamp-poster.jpg', fail: savePoster })
              } else {
                savePoster()
              }
            },
            fail: () => {
              this.shareProductImage('canvas-export-failed')
            },
          })
        }
        img.onerror = () => {
          this.shareProductImage('image-error')
        }
        img.src = product.imageUrls && product.imageUrls[0] ? product.imageUrls[0] : ''
      })
  },

  onShareAppMessage() {
    const sku = this.data.skus[this.data.skuIndex]
    return {
      title: this.data.product ? this.data.product.title : '灯具商城',
      path: `/pages/product/product?id=${this.data.id}${sku ? '&skuId=' + sku.sku.id : ''}`,
      imageUrl: this.data.product && this.data.product.imageUrls ? this.data.product.imageUrls[0] : '',
    }
  },

  onShareTimeline() {
    const sku = this.data.skus[this.data.skuIndex]
    return {
      title: this.data.product ? this.data.product.title : '灯具商城',
      query: `id=${this.data.id}${sku ? '&skuId=' + sku.sku.id : ''}`,
      imageUrl: this.data.product && this.data.product.imageUrls ? this.data.product.imageUrls[0] : '',
    }
  },
})
