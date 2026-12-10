const api = require('../../utils/api')
const config = require('../../config')

Page({
  data: {
    phone: '',
    password: '',
    busy: false,
    error: '',
    envReady: !!config.RESOURCE_ENV,
  },

  onShow() {
    if (api.currentMerchant()) {
      wx.switchTab({ url: '/pages/index/index' })
    }
  },

  onPhone(e) {
    this.setData({ phone: e.detail.value, error: '' })
  },

  onPassword(e) {
    this.setData({ password: e.detail.value, error: '' })
  },

  quick() {
    this.setData({ phone: '13900000001', password: '123456' })
    this.submit('13900000001', '123456')
  },

  onSubmit() {
    this.submit()
  },

  goRegister() {
    wx.navigateTo({ url: '/pages/register/register' })
  },

  goForgot() {
    wx.navigateTo({ url: '/pages/forgot-password/forgot-password' })
  },

  submit(phoneValue, passwordValue) {
    if (this.data.busy) return
    const phone = phoneValue || this.data.phone.trim()
    const password = passwordValue || this.data.password
    if (!phone || !password) {
      this.setData({ error: '请输入手机号与密码' })
      return
    }
    this.setData({ busy: true, error: '' })
    api
      .login(phone, password)
      .then((merchant) => {
        wx.showToast({ title: '欢迎，' + merchant.merchantName, icon: 'success' })
        setTimeout(() => {
          if (merchant.status && merchant.status !== 'approved') {
            wx.redirectTo({ url: '/pages/qualification/qualification' })
          } else {
            wx.switchTab({ url: '/pages/index/index' })
          }
        }, 450)
      })
      .catch((e) => {
        this.setData({ busy: false, error: e.message || '登录失败' })
      })
  },
})
