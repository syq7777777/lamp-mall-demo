const api = require('../../utils/api')
const fmt = require('../../utils/format')

Page({
  data: {
    id: '',
    loading: true,
    loadError: '',
    spu: null,
    skus: [],
    reviews: [],
  },

  onShow() {
    if (this.data.id) this.load()
  },

  onLoad(options) {
    this.setData({ id: options.id || '' })
    this.load()
  },

  replyReview(e) {
    const id = e.currentTarget.dataset.id
    const target = (this.data.reviews || []).find((r) => r._id === id) || {}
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

  editProduct() {
    wx.navigateTo({ url: '/pages/product-edit/product-edit?id=' + this.data.id })
  },

  openPreview() {
    wx.navigateTo({ url: '/pages/product-preview/product-preview?id=' + this.data.id })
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
          reviews: data.reviews || [],
          loading: false,
          loadError: '',
        })
      })
      .catch((e) => {
        this.setData({ loading: false, loadError: e.message || '加载失败' })
        wx.showToast({ title: e.message || '加载失败', icon: 'none' })
      })
  },

  goProducts() {
    if (getCurrentPages().length > 1) wx.navigateBack()
    else wx.reLaunch({ url: '/pages/products/products' })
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
