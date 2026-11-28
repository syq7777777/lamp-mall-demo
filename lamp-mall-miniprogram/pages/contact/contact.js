const api = require('../../utils/api')

Page({
  data: {
    qr: '/assets/service-qr.png',
    name: 'LUMINA 客服',
    lang: 'zh',
  },

  onLoad() {
    const lang = wx.getStorageSync('lumina.lang') || 'zh'
    this.setData({ lang, name: lang === 'en' ? 'LUMINA Service' : 'LUMINA 客服' })
    api
      .getSettings()
      .then((settings) => {
        const first = settings && settings.qrCodes && settings.qrCodes[0]
        if (first && first.image) this.setData({ qr: first.image, name: first.name || (this.data.lang === 'en' ? 'LUMINA Service' : 'LUMINA 客服') })
      })
      .catch(() => {})
  },

  copy() {
    wx.setClipboardData({
      data: 'LUMINA_service',
      success: () => wx.showToast({ title: this.data.lang === 'en' ? 'WeChat ID copied' : '微信号已复制', icon: 'success' }),
    })
  },
})
