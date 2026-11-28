const api = require('../../utils/api')
const fmt = require('../../utils/format')

Page({
  data: {
    loading: true,
    merchant: null,
    history: [],
  },

  edit() {
    wx.navigateTo({ url: '/pages/qualification-edit/qualification-edit' })
  },

  onShow() {
    api
      .qualification()
      .then((merchant) => {
        this.setData({
          merchant: Object.assign({}, merchant, { categoriesText: (merchant.categories || []).join(' / ') }),
          history: (merchant.history || [])
            .slice()
            .reverse()
            .map((h, index) => Object.assign({}, h, { key: index, atText: fmt.dateTime(h.at) })),
          loading: false,
        })
      })
      .catch((e) => {
        this.setData({ loading: false })
        wx.showToast({ title: e.message || '加载失败', icon: 'none' })
      })
  },
})
