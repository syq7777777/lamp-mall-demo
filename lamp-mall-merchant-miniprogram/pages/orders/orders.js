const api = require('../../utils/api')

const tabs = [
  { key: 'all', label: '全部' },
  { key: 'pending_confirm', label: '待确认' },
  { key: 'pending_ship', label: '待发货' },
  { key: 'shipped', label: '已发货' },
  { key: 'completed', label: '已完成' },
]

Page({
  data: {
    loading: true,
    orders: [],
    shown: [],
    tab: 'all',
    tabs,
    needLogin: false,
  },

  onShow() {
    if (!api.currentMerchant()) {
      this.setData({ needLogin: true, loading: false, orders: [], shown: [] })
      return
    }
    this.load()
  },

  load() {
    this.setData({ loading: true })
    api
      .orders()
      .then((orders) => {
        this.setData({ orders, loading: false, needLogin: false })
        this.applyTab()
      })
      .catch((e) => {
        this.setData({ loading: false })
        wx.showToast({ title: e.message || '加载失败', icon: 'none' })
      })
  },

  applyTab() {
    const { tab, orders } = this.data
    this.setData({ shown: tab === 'all' ? orders : orders.filter((o) => o.status === tab) })
  },

  onTab(e) {
    this.setData({ tab: e.currentTarget.dataset.key }, () => this.applyTab())
  },

  goLogin() {
    wx.navigateTo({ url: '/pages/login/login' })
  },

  goDetail(e) {
    wx.navigateTo({ url: '/pages/order-detail/order-detail?id=' + e.currentTarget.dataset.id })
  },

  onPullDownRefresh() {
    this.load()
    setTimeout(() => wx.stopPullDownRefresh(), 500)
  },
})
