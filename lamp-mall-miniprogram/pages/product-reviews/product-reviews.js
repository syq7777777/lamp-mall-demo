const api = require('../../utils/api')

Page({
  data: {
    id: '',
    loading: true,
    productTitle: '',
    reviews: [],
    reviewCount: 0,
  },

  onLoad(options) {
    this.setData({ id: options.id || '' })
    this.load()
  },

  async load() {
    try {
      const data = await api.getProduct(this.data.id)
      const reviews = (data.reviews || []).map((r) => Object.assign({}, r, {
        stars: '★★★★★'.slice(0, r.rating) + '☆☆☆☆☆'.slice(0, 5 - r.rating),
        dateText: r.dateText || (r.createdAt ? String(r.createdAt).slice(0, 10) : ''),
        images: r.images || [],
        videos: r.videos || [],
      }))
      await this.resolveMedia(reviews)
      this.setData({
        productTitle: (data.spu && data.spu.title) || '',
        reviews,
        reviewCount: reviews.length,
        loading: false,
      })
    } catch (e) {
      this.setData({ loading: false })
      wx.showToast({ title: e.message || '加载失败', icon: 'none' })
    }
  },

  async resolveMedia(reviews) {
    if (!wx.cloud || !wx.cloud.getTempFileURL) return
    const fileList = []
    const collect = (list) => (list || []).forEach((src) => {
      if (src && src.indexOf('cloud://') === 0 && fileList.indexOf(src) < 0) fileList.push(src)
    })
    reviews.forEach((r) => {
      collect(r.images)
      collect(r.videos)
      if (r.followUp) {
        collect(r.followUp.images)
        collect(r.followUp.videos)
      }
    })
    if (!fileList.length) return
    try {
      const res = await wx.cloud.getTempFileURL({ fileList })
      const map = {}
      ;(res.fileList || []).forEach((file) => {
        if (file.fileID && file.tempFileURL) map[file.fileID] = file.tempFileURL
      })
      reviews.forEach((r) => {
        r.images = r.images.map((src) => map[src] || src)
        r.videos = r.videos.map((src) => map[src] || src)
        if (r.followUp) {
          r.followUp.images = (r.followUp.images || []).map((src) => map[src] || src)
          r.followUp.videos = (r.followUp.videos || []).map((src) => map[src] || src)
        }
      })
    } catch (e) {
      // keep original file ids if temporary URLs cannot be resolved
    }
  },

  previewImage(e) {
    wx.previewImage({ current: e.currentTarget.dataset.src, urls: [e.currentTarget.dataset.src] })
  },
})
