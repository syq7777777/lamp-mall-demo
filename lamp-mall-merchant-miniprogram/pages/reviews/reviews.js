const api = require('../../utils/api')

Page({
  data: { loading: true, list: [] },

  onShow() {
    this.load()
  },

  async load() {
    this.setData({ loading: true })
    try {
      const rows = await api.reviews()
      const list = rows.map((r) => Object.assign({}, r, {
        stars: '★★★★★'.slice(0, r.rating) + '☆☆☆☆☆'.slice(0, 5 - r.rating),
        images: r.images || [],
        videos: r.videos || [],
        dateText: (r.createdAt || '').slice(0, 10),
      }))
      this.setData({ list, loading: false })
    } catch (e) {
      this.setData({ loading: false })
      wx.showToast({ title: e.message || '评价加载失败', icon: 'none' })
    }
  },

  preview(e) {
    const src = e.currentTarget.dataset.src
    const images = this.data.list.reduce((all, r) => all.concat(r.images || []), [])
    if (src) wx.previewImage({ current: src, urls: images })
  },
})
