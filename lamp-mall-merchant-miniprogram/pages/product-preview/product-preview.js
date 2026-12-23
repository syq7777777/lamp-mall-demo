const api = require('../../utils/api')
const fmt = require('../../utils/format')

const starsOf = (rating) => {
  const n = Math.max(0, Math.min(5, Number(rating) || 0))
  return '★'.repeat(n) + '☆'.repeat(5 - n)
}

Page({
  data: {
    id: '',
    loading: true,
    spu: null,
    skus: [],
    skuIndex: 0,
    reviews: [],
    reviewCount: 0,
    ratingText: '—',
    readOnly: false,
  },

  onLoad(options) {
    this.setData({ id: options.id || '', readOnly: options.readOnly === '1' })
    this.load()
  },

  onShow() {
    if (this.data.id && !this.data.loading) this.load()
  },

  load() {
    const fetcher = this.data.readOnly ? api.publicProduct : api.productDetail
    fetcher(this.data.id)
      .then((data) => {
        const me = api.currentMerchant ? api.currentMerchant() : null
        const skus = (data.skus || []).map((entry, index) => {
          const offers = entry.offers || []
          const mine = me ? offers.find((o) => o.merchantId === me.id) : null
          const prices = offers
            .map((o) => Number(o.price != null ? o.price : String(o.priceText || '').replace(/,/g, '')) || 0)
            .filter((n) => n > 0)
          return Object.assign({}, entry, {
            key: index,
            minPriceText: prices.length ? fmt.money(Math.min.apply(null, prices)) : '—',
            totalStock: offers.reduce((sum, o) => sum + (Number(o.stock) || 0), 0),
            unit: (offers[0] && offers[0].unit) || '件',
            myOfferId: mine ? (mine.offerId || mine.id || '') : '',
          })
        })
        const reviews = (data.reviews || []).map((r) => Object.assign({}, r, {
          stars: starsOf(r.rating),
          dateText: r.dateText || (r.createdAt || '').slice(0, 10),
        }))
        const ratings = reviews.map((r) => Number(r.rating) || 0).filter((n) => n > 0)
        this.setData({
          spu: Object.assign({}, data.spu, {
            imageUrls: data.spu.imageUrls && data.spu.imageUrls.length ? data.spu.imageUrls : data.spu.images || [],
          }),
          skus,
          reviews,
          reviewCount: reviews.length,
          ratingText: ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : '—',
          loading: false,
        })
      })
      .catch((e) => {
        if (!this.data.readOnly) {
          this.setData({ readOnly: true }, () => this.load())
          return
        }
        this.setData({ loading: false })
        wx.showToast({ title: e.message || '加载失败', icon: 'none' })
      })
  },

  pickSku(e) {
    this.setData({ skuIndex: Number(e.currentTarget.dataset.index) || 0 })
  },

  quoteOffer(e) {
    const index = Number(e.currentTarget.dataset.index) || 0
    const entry = (this.data.skus || [])[index]
    const spu = this.data.spu
    if (!entry || !entry.sku || !spu) return
    if (entry.myOfferId) {
      wx.navigateTo({ url: '/pages/offer-edit/offer-edit?id=' + encodeURIComponent(entry.myOfferId) })
      return
    }
    wx.navigateTo({ url: '/pages/offer-edit/offer-edit?spuId=' + encodeURIComponent(spu.id) + '&skuId=' + encodeURIComponent(entry.sku.id) + '&spuTitle=' + encodeURIComponent(spu.title || '') + '&skuLabel=' + encodeURIComponent(entry.sku.label || '') })
  },

  replyReview(e) {
    if (this.data.readOnly) return
    const id = e.currentTarget.dataset.id
    const target = (this.data.reviews || []).find((r) => (r._id || r.id) === id) || {}
    wx.showModal({
      title: target.reply ? '修改回复' : '回复评价',
      editable: true,
      content: target.reply || '',
      placeholderText: '请输入回复内容',
      success: (res) => {
        if (!res.confirm) return
        const reply = String(res.content || '').trim()
        if (!reply) {
          wx.showToast({ title: '请填写回复内容', icon: 'none' })
          return
        }
        api
          .replyReview(id, reply)
          .then(() => {
            wx.showToast({ title: '回复已保存', icon: 'success' })
            this.load()
          })
          .catch((err) => wx.showToast({ title: err.message || '回复失败', icon: 'none' }))
      },
    })
  },
})
