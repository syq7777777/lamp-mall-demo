const api = require('../../utils/api')

Page({
  data: {
    merchant: null,
    needLogin: false,
  },

  onShow() {
    const merchant = api.currentMerchant()
    this.setData({
      merchant: merchant ? Object.assign({}, merchant, { avatar: (merchant.merchantName || '店').charAt(0) }) : null,
      needLogin: !merchant,
    })
  },

  goLogin() {
    wx.navigateTo({ url: '/pages/login/login' })
  },

  goNotifications() {
    wx.navigateTo({ url: '/pages/notifications/notifications' })
  },

  goReviews() {
    wx.navigateTo({ url: '/pages/reviews/reviews' })
  },

  goOffers() {
    wx.navigateTo({ url: '/pages/offers/offers' })
  },

  goQualification() {
    wx.navigateTo({ url: '/pages/qualification/qualification' })
  },

  goProducts() {
    wx.switchTab({ url: '/pages/products/products' })
  },

  goOrders() {
    wx.switchTab({ url: '/pages/orders/orders' })
  },

  logout() {
    wx.showModal({
      title: '退出商家工作台？',
      content: '退出后需要重新用商家手机号登录。',
      success: (res) => {
        if (!res.confirm) return
        api.logout().then(() => {
          this.setData({ merchant: null, needLogin: true })
          wx.showToast({ title: '已退出登录', icon: 'none' })
          setTimeout(() => wx.navigateTo({ url: '/pages/login/login' }), 400)
        })
      },
    })
  },
})
