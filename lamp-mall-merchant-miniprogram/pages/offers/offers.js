const api = require('../../utils/api')
const fmt = require('../../utils/format')

Page({
  data: {
    loading: true,
    list: [],
    shown: [],
    tab: 'all',
    tabs: [
      { key: 'all', label: '全部' },
      { key: 'pending_review', label: '待审核' },
      { key: 'active', label: '已生效' },
      { key: 'rejected', label: '已驳回' },
    ],
    counts: {},
  },

  onShow() {
    this.load()
  },

  load() {
    this.setData({ loading: true })
    api
      .offers()
      .then(async (list) => {
        const rows = list.map((item) => {
          const meta = fmt.offerMeta(item.status)
          return Object.assign({}, item, { statusLabel: meta.label, statusTone: meta.tone })
        })
        await this.resolveImages(rows)
        const counts = { all: rows.length }
        rows.forEach((r) => { counts[r.status] = (counts[r.status] || 0) + 1 })
        this.setData({ list: rows, counts, loading: false }, () => this.applyTab())
      })
      .catch((e) => {
        this.setData({ loading: false })
        wx.showToast({ title: e.message || '加载失败', icon: 'none' })
      })
  },

  async resolveImages(rows) {
    if (!wx.cloud || !wx.cloud.getTempFileURL) return
    const fileList = rows.map((r) => r.image).filter((src) => src && src.indexOf('cloud://') === 0)
    if (!fileList.length) return
    try {
      const res = await wx.cloud.getTempFileURL({ fileList })
      const map = {}
      ;(res.fileList || []).forEach((f) => { if (f.fileID && f.tempFileURL) map[f.fileID] = f.tempFileURL })
      rows.forEach((r) => { if (map[r.image]) r.image = map[r.image] })
    } catch (e) {
      // 保留云文件 ID
    }
  },

  applyTab() {    const { tab, list } = this.data
    this.setData({ shown: tab === 'all' ? list : list.filter((item) => item.status === tab) })
  },

  onTab(e) {
    this.setData({ tab: e.currentTarget.dataset.key }, () => this.applyTab())
  },

  edit(e) {
    const { id, spu, sku } = e.currentTarget.dataset
    wx.navigateTo({ url: `/pages/offer-edit/offer-edit?id=${id}&spuId=${spu}&skuId=${sku}` })
  },

  remove(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '删除报价',
      content: '删除后报价会失效，确定吗？',
      success: (res) => {
        if (!res.confirm) return
        api.deleteOffer(id).then(() => {
          wx.showToast({ title: '已删除', icon: 'success' })
          this.load()
        }).catch((err) => wx.showToast({ title: err.message || '删除失败', icon: 'none' }))
      },
    })
  },
})
