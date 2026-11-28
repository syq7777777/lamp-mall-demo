const api = require('../../utils/api')

Page({
  data: {
    saving: false,
    form: { phone: '', password: '', password2: '', shopName: '', legalPerson: '', licenseNo: '', address: '' },
  },

  onField(e) {
    this.setData({ ['form.' + e.currentTarget.dataset.field]: e.detail.value })
  },

  async submit() {
    if (this.data.saving) return
    const f = this.data.form
    if (!f.phone || !f.password) return wx.showToast({ title: '请填写手机号和密码', icon: 'none' })
    if (f.password !== f.password2) return wx.showToast({ title: '两次密码不一致', icon: 'none' })
    if (!f.shopName || !f.legalPerson) return wx.showToast({ title: '请填写店铺名称和法人', icon: 'none' })
    this.setData({ saving: true })
    try {
      await api.registerMerchant(f)
      wx.showToast({ title: '注册成功，待平台审核', icon: 'success' })
      setTimeout(() => wx.redirectTo({ url: '/pages/qualification/qualification' }), 600)
    } catch (e) {
      wx.showToast({ title: e.message || '注册失败', icon: 'none' })
    } finally {
      this.setData({ saving: false })
    }
  },

  goLogin() {
    wx.navigateBack()
  },
})
