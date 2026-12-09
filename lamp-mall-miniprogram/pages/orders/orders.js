const api = require('../../utils/api')
const navTitle = require('../../utils/nav-title')
const { localizeOrder } = require('../../utils/order-i18n')

const tabs = [
  { key: 'all', label: '全部' },
  { key: 'pending_confirm', label: '待确认' },
  { key: 'pending_ship', label: '待发货' },
  { key: 'shipped', label: '待收货' },
  { key: 'completed', label: '已完成' },
  { key: 'cancelled', label: '已取消' },
]
const tabsEn = [
  { key: 'all', label: 'All' },
  { key: 'pending_confirm', label: 'To confirm' },
  { key: 'pending_ship', label: 'To ship' },
  { key: 'shipped', label: 'To receive' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
]

Page({
  data: {
    logged: false,
    loading: true,
    orders: [],
    shown: [],
    tab: 'all',
    tabs,
    lang: 'zh',
  },

  onShow() {
    navTitle.apply(wx.getStorageSync('lumina.lang') || 'zh')
    const user = api.currentUser()
    const lang = wx.getStorageSync('lumina.lang') || 'zh'
    this.setData({ logged: !!user, lang, tabs: lang === 'en' ? tabsEn : tabs }, () => {
      if (user) this.load()
    })
    const wanted = wx.getStorageSync('lumina.mp.ordersTab')
    if (wanted) {
      wx.removeStorageSync('lumina.mp.ordersTab')
      this.setData({ tab: wanted })
    }
  },

  async load() {
    this.setData({ loading: true })
    try {
      const orders = (await api.listOrders()).map((order) => {
        const localized = localizeOrder(order, this.data.lang)
        return Object.assign({}, localized, {
          reviewable: (order.items || []).some((item) => !item.reviewed),
        })
      })
      this.setData({ orders, loading: false })
      this.applyTab()
    } catch (e) {
      this.setData({ loading: false })
      wx.showToast({ title: this.data.lang === 'en' ? 'Failed to load orders' : (e.message || '订单加载失败'), icon: 'none' })
    }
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

  goProduct(e) {
    const id = e.currentTarget.dataset.id
    if (!id) return
    wx.navigateTo({ url: '/pages/product/product?id=' + id })
  },

  cancel(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: this.data.lang === 'en' ? 'Cancel this order?' : '取消订单？',
      content: this.data.lang === 'en' ? 'Stock is released immediately and the order cannot be restored.' : '取消后库存立即释放，订单不可恢复。',
      confirmText: this.data.lang === 'en' ? 'Cancel order' : '取消订单',
      cancelText: this.data.lang === 'en' ? 'Keep order' : '保留订单',
      success: async (res) => {
        if (!res.confirm) return
        try {
          await api.cancelOrder(id)
          wx.showToast({ title: this.data.lang === 'en' ? 'Order cancelled' : '订单已取消', icon: 'success' })
          this.load()
        } catch (err) {
          wx.showToast({ title: this.data.lang === 'en' ? 'Cancel failed' : (err.message || '取消失败'), icon: 'none' })
        }
      },
    })
  },

  confirm(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: this.data.lang === 'en' ? 'Confirm receipt?' : '确认收货？',
      content: this.data.lang === 'en' ? 'The order will be completed and you can review the lamp.' : '确认后订单完成，就可以评价这盏灯了。',
      confirmText: this.data.lang === 'en' ? 'Confirm' : '确认收货',
      cancelText: this.data.lang === 'en' ? 'Not yet' : '暂不确认',
      success: async (res) => {
        if (!res.confirm) return
        try {
          await api.confirmReceipt(id)
          wx.showToast({ title: this.data.lang === 'en' ? 'Receipt confirmed' : '已确认收货', icon: 'success' })
          this.load()
        } catch (err) {
          wx.showToast({ title: this.data.lang === 'en' ? 'Operation failed' : (err.message || '操作失败'), icon: 'none' })
        }
      },
    })
  },

  goHome() {
    wx.switchTab({ url: '/pages/index/index' })
  },
})
