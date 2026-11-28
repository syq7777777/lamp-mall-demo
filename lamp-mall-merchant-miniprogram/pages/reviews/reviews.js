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
      await this.resolveMedia(list)
      this.setData({ list, loading: false })
    } catch (e) {
      this.setData({ loading: false })
      wx.showToast({ title: e.message || '评价加载失败', icon: 'none' })
    }
  },

  async resolveMedia(list) {
    if (!wx.cloud || !wx.cloud.getTempFileURL) return
    const fileList = []
    list.forEach((r) => {
      ;[...(r.images || []), ...(r.videos || [])].forEach((src) => {
        if (src && src.indexOf('cloud://') === 0 && fileList.indexOf(src) < 0) fileList.push(src)
      })
    })
    if (!fileList.length) return
    try {
      const res = await wx.cloud.getTempFileURL({ fileList })
      const map = {}
      ;(res.fileList || []).forEach((f) => { if (f.fileID && f.tempFileURL) map[f.fileID] = f.tempFileURL })
      list.forEach((r) => {
        r.images = (r.images || []).map((src) => map[src] || src)
        r.videos = (r.videos || []).map((src) => map[src] || src)
      })
    } catch (e) {
      // 保留云文件 ID
    }
  },

  preview(e) {
    const src = e.currentTarget.dataset.src
    const images = this.data.list.reduce((all, r) => all.concat(r.images || []), [])
    if (src) wx.previewImage({ current: src, urls: images })
  },
})
