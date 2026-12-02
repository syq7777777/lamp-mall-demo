const api = require('../../utils/api')

Page({
  data: {
    saving: false,
    form: {
      shopName: '',
      legalPerson: '',
      licenseNo: '',
      contactPhone: '',
      address: '',
    },
  },

  onShow() {
    api
      .qualification()
      .then((merchant) => {
        this.setData({
          form: {
            shopName: merchant.shopName || merchant.brand || '',
            legalPerson: merchant.legalPerson || merchant.contactName || '',
            licenseNo: merchant.licenseNo || '',
            contactPhone: merchant.contactPhone || '',
            address: merchant.address || '',
          },
        })
      })
      .catch((e) => wx.showToast({ title: e.message || '加载失败', icon: 'none' }))
  },

  onField(e) {
    this.setData({ ['form.' + e.currentTarget.dataset.field]: e.detail.value })
  },

  async save() {
    if (this.data.saving) return
    const f = this.data.form
    if (!f.shopName.trim() || !f.legalPerson.trim()) {
      wx.showToast({ title: '请填写店铺名称和法人姓名', icon: 'none' })
      return
    }
    if (!/^1[3-9]\d{9}$/.test(f.contactPhone.trim())) {
      wx.showToast({ title: '请填写正确联系电话', icon: 'none' })
      return
    }
    if (!f.licenseNo.trim() || !f.address.trim()) {
      wx.showToast({ title: '请填写营业执照号和地址', icon: 'none' })
      return
    }
    this.setData({ saving: true })
    try {
      await api.saveQualification({
        shopName: f.shopName.trim(),
        legalPerson: f.legalPerson.trim(),
        licenseNo: f.licenseNo.trim(),
        contactPhone: f.contactPhone.trim(),
        address: f.address.trim(),
        brand: f.shopName.trim(),
        contactName: f.legalPerson.trim(),
      })
      wx.showToast({ title: '商家认证已提交', icon: 'success' })
      setTimeout(() => wx.navigateBack(), 500)
    } catch (e) {
      wx.showToast({ title: e.message || '提交失败', icon: 'none' })
    } finally {
      this.setData({ saving: false })
    }
  },
})
