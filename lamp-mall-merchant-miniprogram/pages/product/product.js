const api = require('../../utils/api')
const fmt = require('../../utils/format')

Page({
  data: {
    id: '',
    loading: true,
    spu: null,
    skus: [],
  },

  onShow() {
    if (this.data.id) this.load()
  },

  onLoad(options) {
    this.setData({ id: options.id || '' })
    this.load()
  },

  editProduct() {
    wx.navigateTo({ url: '/pages/product-edit/product-edit?id=' + this.data.id })
  },

  addOffer(e) {
    const d = e.currentTarget.dataset
    wx.navigateTo({
      url:
        '/pages/offer-edit/offer-edit?spuId=' + d.spuId +
        '&skuId=' + d.skuId +
        '&spuTitle=' + encodeURIComponent(this.data.spu.title) +
        '&skuLabel=' + encodeURIComponent(d.skuLabel || ''),
    })
  },

  editOffer(e) {
    wx.navigateTo({ url: '/pages/offer-edit/offer-edit?id=' + e.currentTarget.dataset.id })
  },

  load() {
    api
      .productDetail(this.data.id)
      .then(async (data) => {
        const meta = fmt.spuMeta(data.spu.status)
        const skus = data.skus.map((entry, index) => ({
          key: index,
          sku: entry.sku,
          offers: entry.offers.map((offer) => {
            const om = fmt.offerMeta(offer.status)
            return Object.assign({}, offer, { statusLabel: om.label, statusTone: om.tone })
          }),
        }))
        await this.resolveSkuImages(skus)
        this.setData({
          spu: Object.assign({}, data.spu, { statusLabel: meta.label, statusTone: meta.tone }),
          skus,
          loading: false,
        })
      })
      .catch((e) => {
        this.setData({ loading: false })
        wx.showToast({ title: e.message || '加载失败', icon: 'none' })
      })
  },

  async resolveSkuImages(skus) {
    if (!wx.cloud || !wx.cloud.getTempFileURL) return
    const fileList = []
    skus.forEach((entry) => {
      const src = entry.sku && entry.sku.image
      if (src && src.indexOf('cloud://') === 0 && fileList.indexOf(src) < 0) fileList.push(src)
    })
    if (!fileList.length) return
    try {
      const res = await wx.cloud.getTempFileURL({ fileList })
      const map = {}
      ;(res.fileList || []).forEach((f) => { if (f.fileID && f.tempFileURL) map[f.fileID] = f.tempFileURL })
      skus.forEach((entry) => {
        if (entry.sku && map[entry.sku.image]) entry.sku.image = map[entry.sku.image]
      })
    } catch (e) {
      // 保留云文件 ID
    }
  },
})
