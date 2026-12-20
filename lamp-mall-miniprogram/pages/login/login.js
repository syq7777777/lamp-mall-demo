const api = require('../../utils/api')
const navTitle = require('../../utils/nav-title')
const config = require('../../config')

Page({
  data: {
    cloudMode: !!config.CLOUD_ENV,
    phone: '',
    password: '',
    password2: '',
    code: '',
    codeBusy: false,
    codeCooldown: false,
    codeText: '获取验证码',
    mode: 'login',
    busy: false,
    busyAction: '',
    error: '',
    lang: 'zh',
  },

  onShow() {
    navTitle.apply(wx.getStorageSync('lumina.lang') || 'zh')
    const lang = wx.getStorageSync('lumina.lang') || 'zh'
    this.setData({ lang })
    if (api.currentUser()) this.leave()
  },

  pick(zh, en) { return this.data.lang === 'en' ? en : zh },

  localizeError(e, zhFallback, enFallback) {
    const msg = (e && e.message) || ''
    if (this.data.lang !== 'en') return msg || zhFallback
    const map = {
      '手机号或密码错误': 'Incorrect phone or password',
      '账号或密码错误': 'Incorrect phone or password',
      '该手机号已注册': 'This phone number is already registered',
      '该手机号尚未注册': 'This phone number is not registered',
      '验证码错误': 'Incorrect verification code',
      '手机号格式不正确': 'Invalid phone number',
      '密码至少 8 位': 'Password must be at least 8 characters',
      '账号已被平台禁用，请联系客服': 'This account is disabled. Please contact customer service.',
      '该账号无权登录顾客端': 'This account cannot sign in to the customer app',
    }
    return map[msg] || enFallback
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

  async sendCode() {
    if (this.data.codeBusy || this.data.codeCooldown) return
    const phone = this.data.phone.trim()
    if (!/^1[3-9]\d{9}$/.test(phone)) {
      this.setData({ error: this.pick('请先填写正确手机号', 'Enter a valid phone first') })
      return
    }
    this.setData({ codeBusy: true, codeText: this.pick('发送中…', 'Sending…'), error: '' })
    try {
      await api.sendSmsCode(phone)
      wx.showToast({ title: this.pick('验证码已发送', 'Code sent'), icon: 'success' })
      let left = 60
      this.setData({ codeBusy: false, codeCooldown: true, codeText: left + this.pick('s 后重发', 's') })
      const timer = setInterval(() => {
        left -= 1
        if (left <= 0) {
          clearInterval(timer)
          this.setData({ codeBusy: false, codeCooldown: false, codeText: this.pick('重新获取', 'Resend code') })
        } else {
          this.setData({ codeText: left + this.pick('s 后重发', 's') })
        }
      }, 1000)
    } catch (e) {
      this.setData({ codeBusy: false, codeCooldown: false, codeText: this.pick('获取验证码', 'Send code') })
      this.setData({ error: this.localizeError(e, '验证码发送失败', 'Could not send code') })
    }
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
    if (!this.data.phone || !this.data.password) return this.setData({ error: this.pick('请输入手机号和密码', 'Enter phone and password') })
    if (this.data.password.length < 8) return this.setData({ error: this.pick('密码至少 8 位', 'Password must be at least 8 characters') })
    if (this.data.password !== this.data.password2) return this.setData({ error: this.pick('两次密码不一致', 'Passwords do not match') })
    this.setData({ busy: true, error: '' })
    try {
      const user = await api.register(this.data.phone.trim(), this.data.password, this.data.code.trim())
      wx.redirectTo({ url: '/pages/profile-setup/profile-setup' })
      return user
    } catch (e) {
      this.setData({ busy: false, error: this.localizeError(e, '注册失败', 'Registration failed') })
    }
  },

  async submitForgot() {
    if (this.data.busy) return
    if (!this.data.phone || !this.data.password) return this.setData({ error: this.pick('请输入手机号和新密码', 'Enter phone and new password') })
    if (this.data.password.length < 8) return this.setData({ error: this.pick('密码至少 8 位', 'Password must be at least 8 characters') })
    this.setData({ busy: true, error: '' })
    try {
      await api.resetPassword(this.data.phone.trim(), this.data.password, this.data.code.trim())
      wx.showToast({ title: this.pick('密码已重置', 'Password reset'), icon: 'success' })
      this.setData({ busy: false, mode: 'login' })
    } catch (e) {
      this.setData({ busy: false, error: this.localizeError(e, '重置失败', 'Reset failed') })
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
    this.setData({ busy: true, busyAction: 'wechat', error: '' })
    try {
      const user = await api.login()
      wx.showToast({ title: this.pick('欢迎，', 'Welcome, ') + (user.username || user.name), icon: 'success' })
      setTimeout(() => this.leave(), 500)
    } catch (e) {
      this.setData({ busy: false, error: this.localizeError(e, '登录失败', 'Sign-in failed') })
    }
  },

  async phoneLogin() {
    if (this.data.busy) return
    const phone = this.data.phone.trim()
    const password = this.data.password
    if (!phone || !password) {
      this.setData({ error: this.pick('请输入手机号与密码', 'Enter phone and password') })
      return
    }
    this.setData({ busy: true, busyAction: 'phone', error: '' })
    try {
      const user = await api.loginByPhone(phone, password)
      wx.showToast({ title: this.pick('欢迎回来，', 'Welcome back, ') + (user.username || user.name), icon: 'success' })
      setTimeout(() => this.leave(), 450)
    } catch (e) {
      this.setData({ busy: false, error: this.localizeError(e, '登录失败', 'Sign-in failed') })
    }
  },

  async submit(phoneValue, passwordValue) {
    if (this.data.busy) return
    this.setData({ busy: true, error: '' })
    try {
      const phone = phoneValue || this.data.phone.trim()
      const password = passwordValue || this.data.password
      await api.login(phone, password)
      wx.showToast({ title: this.pick('欢迎回来', 'Welcome back'), icon: 'success' })
      setTimeout(() => this.leave(), 450)
    } catch (e) {
      this.setData({ busy: false, error: this.localizeError(e, '登录失败', 'Sign-in failed') })
    }
  },

  leave() {
    const pages = getCurrentPages()
    if (pages.length > 1) wx.navigateBack()
    else wx.switchTab({ url: '/pages/index/index' })
  },
})
