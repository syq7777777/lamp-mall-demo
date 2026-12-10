const api = require('../../utils/api')

Page({
  data: {
    phone: '',
    code: '',
    password: '',
    password2: '',
    codeBusy: false,
    codeCooldown: false,
    codeText: '获取验证码',
    busy: false,
  },

  onField(e) {
    this.setData({ [e.currentTarget.dataset.field]: e.detail.value })
  },

  async sendCode() {
    if (this.data.codeBusy || this.data.codeCooldown) return
    const phone = String(this.data.phone || '').trim()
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
          this.setData({ codeCooldown: false, codeText: '重新获取' })
        } else {
          this.setData({ codeText: left + 's 后重发' })
        }
      }, 1000)
    } catch (e) {
      this.setData({ codeBusy: false, codeCooldown: false, codeText: '获取验证码' })
      wx.showToast({ title: e.message || '验证码发送失败', icon: 'none' })
    }
  },

  goBack() {
    wx.navigateBack()
  },

  async submit() {    if (this.data.busy) return
    const phone = String(this.data.phone || '').trim()
    const code = String(this.data.code || '').trim()
    if (!/^1[3-9]\d{9}$/.test(phone)) return wx.showToast({ title: '手机号格式不正确', icon: 'none' })
    if (!/^\d{6}$/.test(code)) return wx.showToast({ title: '请填写 6 位验证码', icon: 'none' })
    if (this.data.password.length < 8) return wx.showToast({ title: '密码至少 8 位', icon: 'none' })
    if (this.data.password !== this.data.password2) return wx.showToast({ title: '两次密码不一致', icon: 'none' })
    this.setData({ busy: true })
    try {
      await api.resetPassword(phone, this.data.password, code)
      wx.showToast({ title: '密码已重置', icon: 'success' })
      setTimeout(() => wx.navigateBack(), 500)
    } catch (e) {
      wx.showToast({ title: e.message || '重置失败', icon: 'none' })
    } finally {
      this.setData({ busy: false })
    }
  },
})
