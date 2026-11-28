const api = require('../../utils/api')
const fmt = require('../../utils/format')

Page({
  data: {
    needLogin: false,
    loading: true,
    list: [],
  },

  onShow() {
    if (!api.currentMerchant()) {
      this.setData({ needLogin: true, loading: false, list: [] })
      return
    }
    this.load()
  },

  load() {
    this.setData({ loading: true })
    api
      .products()
      .then((list) => {
        this.setData({
          list: list.map((item) => {
            const meta = fmt.spuMeta(item.status)
            return Object.assign({}, item, { statusLabel: meta.label, statusTone: meta.tone })
          }),
          loading: false,
          needLogin: false,
        })
      })
      .catch((e) => {
        this.setData({ loading: false })
        wx.showToast({ title: e.message || '加载失败', icon: 'none' })
      })
  },

  goLogin() {
    wx.navigateTo({ url: '/pages/login/login' })
  },

  goCreate() {
    wx.navigateTo({ url: '/pages/product-edit/product-edit' })
  },

  goDetail(e) {
    wx.navigateTo({ url: '/pages/product/product?id=' + e.currentTarget.dataset.id })
  },
})
