const api = require('../../utils/api')
const navTitle = require('../../utils/nav-title')
const fmt = require('../../utils/format')
const { localizeSpu, localizeSkuLabel, localizeMaterial } = require('../../utils/content-i18n')

Page({
  data: {
    id: '',
    merchantName: '',
    loading: true,
    product: null,
    soldOut: false,
    skus: [],
    skuIndex: 0,
    offers: [],
    offerIndex: 0,
    ratingText: '—',
    reviewCount: 0,
    logged: false,
    lang: 'zh',
    platformPriceText: '',
  },

  onLoad(options) {
    this.setData({ id: options.id || '', lang: wx.getStorageSync('lumina.lang') || 'zh' })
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
          minPriceText: fmt.money(s.minPrice),
          maxPriceText: fmt.money(s.maxPrice),
          offers: s.offers.map((o) =>
            Object.assign({}, o, { priceText: fmt.money(o.price), validToText: fmt.dateOnly(o.validTo) }),
          ),
        }),
      )
      await this.resolveSkuImages(skus)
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
        ratingText: data.rating ? data.rating.toFixed(1) : '—',
        reviewCount,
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

  async resolveServiceQr(product) {
    const src = product.serviceQrImage || ''
    if (!src) return
    if (src.indexOf('cloud://') === 0 && wx.cloud && wx.cloud.getTempFileURL) {
      try {
        const res = await wx.cloud.getTempFileURL({ fileList: [src] })
        const first = res.fileList && res.fileList[0]
        if (first && first.tempFileURL) product.serviceQrUrl = first.tempFileURL
      } catch (e) {
        product.serviceQrUrl = src
      }
    } else {
      product.serviceQrUrl = src
    }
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
      ;[...(r.images || []), ...(r.videos || [])].forEach((src) => {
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
      })
    } catch (e) {
      /* 保持原 fileID */
    }
  },

  syncSku(index) {    const sku = this.data.skus[index]
    if (!sku) return
    this.setData({
      skuIndex: index,
      offers: sku.offers,
      offerIndex: 0,
    })
  },

  pickSku(e) {
    this.syncSku(Number(e.currentTarget.dataset.index))
  },

  pickOffer(e) {
    this.setData({ offerIndex: Number(e.currentTarget.dataset.index) })
  },

  previewImage(e) {
    const urls = this.data.product.imageUrls
    wx.previewImage({ current: e.currentTarget.dataset.src, urls })
  },

  previewSkuImage() {
    const sku = this.data.skus[this.data.skuIndex]
    const src = sku && sku.sku && sku.sku.image
    if (src) wx.previewImage({ current: src, urls: [src] })
  },

  previewOfferImage(e) {
    const src = e.currentTarget.dataset.src
    if (src) wx.previewImage({ current: src, urls: [src] })
  },

  previewReviewImage(e) {
    const src = e.currentTarget.dataset.src
    const urls = (this.data.product && this.data.product.reviews || []).reduce((all, r) => all.concat(r.images || []), [])
    if (src) wx.previewImage({ current: src, urls: urls.length ? urls : [src] })
  },

  goImage() {
    wx.switchTab({ url: '/pages/image-search/image-search' })
  },

  goContact() {
    const product = this.data.product || {}
    const query = []
    if (product.id) query.push('spuId=' + encodeURIComponent(product.id))
    if (product.serviceWechatId) query.push('wechatId=' + encodeURIComponent(product.serviceWechatId))
    const merchantName = this.data.merchantName || product.brand || ''
    if (product.serviceQrUrl) query.push('qr=' + encodeURIComponent(product.serviceQrUrl))
    if (merchantName) query.push('merchant=' + encodeURIComponent(merchantName))
    wx.navigateTo({ url: '/pages/contact/contact' + (query.length ? '?' + query.join('&') : '') })
  },

  onShareAppMessage() {
    const sku = this.data.skus[this.data.skuIndex]
    return {
      title: this.data.product ? this.data.product.title : 'LUMINA 灯具商城',
      path: `/pages/product/product?id=${this.data.id}${sku ? '&skuId=' + sku.sku.id : ''}`,
    }
  },
})
