const api = require('../../utils/api')

Page({
  data: {
    saving: false,
    codeBusy: false,
    codeCooldown: false,
    codeText: '获取验证码',
    form: { phone: '', code: '', password: '', password2: '' },
  },

  onField(e) {
    this.setData({ ['form.' + e.currentTarget.dataset.field]: e.detail.value })
  },

  async sendCode() {
    if (this.data.codeBusy || this.data.codeCooldown) return
    const phone = this.data.form.phone.trim()
    if (!/^1[3-9]\d{9}$/.test(phone)) {
      wx.showToast({ title: '请先填写正确手机号', icon: 'none' })
      return
    }
    this.setData({ codeBusy: true, codeText: '发送中…' })
    try {
      await api.sendSmsCode({ phone })
      wx.showToast({ title: '验证码已发送', icon: 'success' })
      let left = 60
      this.setData({ codeBusy: false, codeCooldown: true, codeText: left + 's 后重发' })
      const timer = setInterval(() => {
        left -= 1
        if (left <= 0) {
          clearInterval(timer)
          this.setData({ codeBusy: false, codeCooldown: false, codeText: '重新获取' })
        } else {
          this.setData({ codeText: left + 's 后重发' })
        }
      }, 1000)
    } catch (e) {
      this.setData({ codeBusy: false, codeCooldown: false, codeText: '获取验证码' })
      wx.showToast({ title: e.message || '验证码发送失败', icon: 'none' })
    }
  },

  async submit() {
    if (this.data.saving) return
    const f = this.data.form
    const phone = f.phone.trim()
    if (!/^1[3-9]\d{9}$/.test(phone)) return wx.showToast({ title: '手机号格式不正确', icon: 'none' })
    if (!/^\d{6}$/.test(f.code.trim())) return wx.showToast({ title: '请填写 6 位验证码', icon: 'none' })
    if (f.password.length < 8) return wx.showToast({ title: '密码至少 8 位', icon: 'none' })
    if (f.password !== f.password2) return wx.showToast({ title: '两次密码不一致', icon: 'none' })
    this.setData({ saving: true })
    try {
      await api.registerMerchant({
        phone,
        code: f.code.trim(),
        password: f.password,
        shopName: '待完善商家',
        legalPerson: '待完善',
      })
      wx.showToast({ title: '注册成功，请完善商家认证', icon: 'success' })
      setTimeout(() => wx.redirectTo({ url: '/pages/qualification-edit/qualification-edit' }), 600)
    } catch (e) {
      const raw = (e && e.message) || ''
      const message = /验证码/.test(raw) && /不正确|过期|错误/.test(raw) ? '验证码错误' : (raw || '注册失败')
      wx.showToast({ title: message, icon: 'none' })
    } finally {
      this.setData({ saving: false })
    }
  },

  goLogin() {
    wx.navigateBack()
  },

  openAgreement(e) {
    const type = e.currentTarget.dataset.type || 'user'
    wx.navigateTo({ url: '/pages/agreement/agreement?type=' + type })
  },
})
