const api = require('../../utils/api')

Page({
  data: {
    qr: '/assets/service-qr.png',
    name: 'LUMINA 客服',
  },

  onLoad() {
    api
      .getSettings()
      .then((settings) => {
        const first = settings && settings.qrCodes && settings.qrCodes[0]
        if (first && first.image) this.setData({ qr: first.image, name: first.name || 'LUMINA 客服' })
      })
      .catch(() => {})
  },

  copy() {
    wx.setClipboardData({
      data: 'LUMINA_service',
      success: () => wx.showToast({ title: '微信号已复制', icon: 'success' }),
    })
  },
})
