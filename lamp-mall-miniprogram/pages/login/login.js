const api = require('../../utils/api')
const config = require('../../config')

Page({
  data: {
    cloudMode: !!config.CLOUD_ENV,
    phone: '',
    password: '',
    password2: '',
    code: '',
    mode: 'login',
    busy: false,
    error: '',
    lang: 'zh',
  },

  onShow() {
    const lang = wx.getStorageSync('lumina.lang') || 'zh'
    this.setData({ lang })
    if (api.currentUser()) this.leave()
  },

  onPhone(e) {
    this.setData({ phone: e.detail.value, error: '' })
  },

  onPassword(e) {
    this.setData({ password: e.detail.value, error: '' })
  },

  onPassword2(e) {
    this.setData({ password2: e.detail.value, error: '' })
  },

  onCode(e) {
    this.setData({ code: e.detail.value, error: '' })
  },

  modeRegister() {
    this.setData({ mode: 'register', error: '' })
  },

  modeForgot() {
    this.setData({ mode: 'forgot', error: '' })
  },

  backLogin() {
    this.setData({ mode: 'login', error: '' })
  },

  openAgreement(e) {
    wx.navigateTo({ url: '/pages/agreement/agreement?type=' + (e.currentTarget.dataset.type || 'user') })
  },

  async submitRegister() {
    if (this.data.busy) return
    if (!this.data.phone || !this.data.password) return this.setData({ error: '请输入手机号和密码' })
    if (this.data.password !== this.data.password2) return this.setData({ error: '两次密码不一致' })
    this.setData({ busy: true, error: '' })
    try {
      const user = await api.register(this.data.phone.trim(), this.data.password, this.data.code.trim())
      wx.showToast({ title: '注册成功', icon: 'success' })
      setTimeout(() => this.leave(), 500)
      return user
    } catch (e) {
      this.setData({ busy: false, error: e.message || '注册失败' })
    }
  },

  async submitForgot() {
    if (this.data.busy) return
    if (!this.data.phone || !this.data.password) return this.setData({ error: '请输入手机号和新密码' })
    this.setData({ busy: true, error: '' })
    try {
      await api.resetPassword(this.data.phone.trim(), this.data.password, this.data.code.trim())
      wx.showToast({ title: '密码已重置', icon: 'success' })
      this.setData({ busy: false, mode: 'login' })
    } catch (e) {
      this.setData({ busy: false, error: e.message || '重置失败' })
    }
  },

  quick() {
    this.setData({ phone: '13800000001', password: '123456' })
    this.submit('13800000001', '123456')
  },

  onLogin() {
    if (this.data.cloudMode) this.cloudLogin()
    else this.submit()
  },

  async cloudLogin() {
    if (this.data.busy) return
    this.setData({ busy: true, error: '' })
    try {
      const user = await api.login()
      wx.showToast({ title: '欢迎，' + user.name, icon: 'success' })
      setTimeout(() => this.leave(), 500)
    } catch (e) {
      this.setData({ busy: false, error: e.message || '登录失败' })
    }
  },

  async phoneLogin() {
    if (this.data.busy) return
    const phone = this.data.phone.trim()
    const password = this.data.password
    if (!phone || !password) {
      this.setData({ error: '请输入手机号与密码' })
      return
    }
    this.setData({ busy: true, error: '' })
    try {
      const user = await api.loginByPhone(phone, password)
      wx.showToast({ title: '欢迎回来，' + user.name, icon: 'success' })
      setTimeout(() => this.leave(), 450)
    } catch (e) {
      this.setData({ busy: false, error: e.message || '登录失败' })
    }
  },

  async submit(phoneValue, passwordValue) {
    if (this.data.busy) return
    this.setData({ busy: true, error: '' })
    try {
      const phone = phoneValue || this.data.phone.trim()
      const password = passwordValue || this.data.password
      await api.login(phone, password)
      wx.showToast({ title: '欢迎回来', icon: 'success' })
      setTimeout(() => this.leave(), 450)
    } catch (e) {
      this.setData({ busy: false, error: e.message || '登录失败' })
    }
  },

  leave() {
    const pages = getCurrentPages()
    if (pages.length > 1) wx.navigateBack()
    else wx.switchTab({ url: '/pages/index/index' })
  },
})
