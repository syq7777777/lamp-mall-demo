const api = require('../../utils/api')

Page({
  data: { loading: true, items: [] },

  onShow() {
    this.load()
  },

  async load() {
    this.setData({ loading: true })
    try {
      const [offers, orders] = await Promise.all([api.offers(), api.orders()])
      const items = []
      offers.forEach((o) => {
        if (o.status === 'rejected') items.push({ id: 'o-' + o.id, type: 'offer', title: `报价被驳回：${o.title}`, note: o.reviewNote || '请重新报价', status: '待处理' })
        if (o.status === 'pending_review') items.push({ id: 'o-' + o.id, type: 'offer', title: `报价待审核：${o.title}`, note: o.skuLabel, status: '审核中' })
      })
      orders.forEach((o) => {
        if (o.status === 'pending_confirm') items.push({ id: 'ord-' + o.id, type: 'order', title: `新订单待确认：${o.no}`, note: o.items[0] ? o.items[0].title : '', status: '待处理' })
        if (o.status === 'pending_ship') items.push({ id: 'ord-' + o.id, type: 'order', title: `新订单待发货：${o.no}`, note: o.items[0] ? o.items[0].title : '', status: '待发货' })
      })
      this.setData({ items, loading: false })
    } catch (e) {
      this.setData({ loading: false })
      wx.showToast({ title: e.message || '加载失败', icon: 'none' })
    }
  },

  openItem(e) {
    const item = this.data.items[Number(e.currentTarget.dataset.index)]
    if (!item) return
    const read = wx.getStorageSync('lumina.merchantRead') || []
    if (read.indexOf(item.id) < 0) {
      wx.setStorageSync('lumina.merchantRead', read.concat([item.id]))
    }
    if (item.type === 'order') wx.navigateTo({ url: '/pages/order-detail/order-detail?id=' + item.id.slice(4) })
    else wx.navigateTo({ url: '/pages/offers/offers' })
  },
})
