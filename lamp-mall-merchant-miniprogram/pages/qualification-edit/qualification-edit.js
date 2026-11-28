const api = require('../../utils/api')

Page({
  data: {
    saving: false,
    form: {
      brand: '',
      shopName: '',
      legalPerson: '',
      address: '',
      contactName: '',
      contactPhone: '',
      licenseNo: '',
      licenseImage: 'business-license',
    },
  },

  onShow() {
    api
      .qualification()
      .then((merchant) => {
        this.setData({
          form: {
            brand: merchant.brand || '',
            shopName: merchant.shopName || merchant.brand || '',
            legalPerson: merchant.legalPerson || '',
            address: merchant.address || '',
            contactName: merchant.contactName || '',
            contactPhone: merchant.contactPhone || '',
            licenseNo: merchant.licenseNo || '',
            licenseImage: merchant.licenseImage || 'business-license',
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
    this.setData({ saving: true })
    try {
      await api.saveQualification(this.data.form)
      wx.showToast({ title: '资质已提交', icon: 'success' })
      setTimeout(() => wx.navigateBack(), 500)
    } catch (e) {
      wx.showToast({ title: e.message || '提交失败', icon: 'none' })
    } finally {
      this.setData({ saving: false })
    }
  },
})
