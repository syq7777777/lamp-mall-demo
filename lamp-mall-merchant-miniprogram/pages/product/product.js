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
      .then((data) => {
        const meta = fmt.spuMeta(data.spu.status)
        this.setData({
          spu: Object.assign({}, data.spu, { statusLabel: meta.label, statusTone: meta.tone }),
          skus: data.skus.map((entry, index) => ({
            key: index,
            sku: entry.sku,
            offers: entry.offers.map((offer) => {
              const om = fmt.offerMeta(offer.status)
              return Object.assign({}, offer, { statusLabel: om.label, statusTone: om.tone })
            }),
          })),
          loading: false,
        })
      })
      .catch((e) => {
        this.setData({ loading: false })
        wx.showToast({ title: e.message || '加载失败', icon: 'none' })
      })
  },
})
