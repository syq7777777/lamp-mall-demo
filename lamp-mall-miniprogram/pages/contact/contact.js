const api = require('../../utils/api')
const navTitle = require('../../utils/nav-title')

Page({
  data: {
    qr: '/assets/service-qr.png',
    name: 'LUMINA 客服',
    wechatId: 'LUMINA_service',
    lang: 'zh',
  },

  onLoad() {
    navTitle.apply(wx.getStorageSync('lumina.lang') || 'zh')
    const lang = wx.getStorageSync('lumina.lang') || 'zh'
    this.setData({ lang, name: lang === 'en' ? 'LUMINA Service' : 'LUMINA 客服' })
    api
      .getSettings()
      .then((settings) => {
        const first = settings && settings.qrCodes && settings.qrCodes[0]
        const wechatId = (settings && settings.serviceWechatId) || (first && first.wechatId) || 'LUMINA_service'
        this.setData({ wechatId })
        if (first && first.image) this.setData({ qr: first.image, name: first.name || (this.data.lang === 'en' ? 'LUMINA Service' : 'LUMINA 客服') })
      })
      .catch(() => {})
  },

  copy() {
    wx.setClipboardData({
      data: this.data.wechatId,
      success: () => wx.showToast({ title: this.data.lang === 'en' ? 'WeChat ID copied' : '微信号已复制', icon: 'success' }),
    })
  },
})
