const config = require('./config')

App({
  globalData: {
    brand: 'LUMINA',
  },
  onLaunch() {
    if (config.CLOUD_ENV && wx.cloud) {
      wx.cloud.init({ env: config.CLOUD_ENV, traceUser: true })
    } else {
      // 本地模式：确保演示数据已初始化
      const { ensureDB } = require('./utils/db')
      ensureDB()
    }
  },
})
