const config = require('./config')

App({
  globalData: {
    brand: 'LUMINA',
    merchant: null,
  },
  onLaunch() {
    if (config.RESOURCE_ENV && wx.cloud) {
      // 具体初始化在 utils/cloud.js 里 await，避免页面过早调用
    }
  },
})
