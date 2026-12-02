const api = require('../../utils/api')
const navTitle = require('../../utils/nav-title')

Page({
  data: {
    qr: '/assets/service-qr.png',
    name: '灯具商城客服',
    wechatId: 'LUMINA_service',
    merchantMode: false,
    showQr: true,
    lang: 'zh',
  },

  onLoad(options) {
    navTitle.apply(wx.getStorageSync('lumina.lang') || 'zh')
    const lang = wx.getStorageSync('lumina.lang') || 'zh'
    const merchantWechatId = decodeURIComponent(options.wechatId || '')
    const merchantName = decodeURIComponent(options.merchant || '')
    const merchantQr = decodeURIComponent(options.qr || '')
    if (merchantWechatId) {
      this.setData({
        lang,
        wechatId: merchantWechatId,
        name: merchantName || (lang === 'en' ? 'Merchant service' : '商家客服'),
        merchantMode: true,
        qr: merchantQr || this.data.qr,
        showQr: !!merchantQr,
      })
      return
    }
    this.setData({ lang, name: lang === 'en' ? 'Lighting Mall Service' : '灯具商城客服' })
    api
      .getSettings()
      .then((settings) => {
        const first = settings && settings.qrCodes && settings.qrCodes[0]
        const wechatId = (settings && settings.serviceWechatId) || (first && first.wechatId) || 'LUMINA_service'
        this.setData({ wechatId })
        if (first && first.image) this.setData({ qr: first.image, name: first.name || (this.data.lang === 'en' ? 'Lighting Mall Service' : '灯具商城客服') })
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
