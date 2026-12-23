const api = require('../../utils/api')

Page({
  data: {
    id: '',
    loading: true,
    receiver: '',
    phone: '',
    region: '',
    regionArray: [],
    detail: '',
    saving: false,
    selectForOrder: false,
  },

  onLoad(options) {
    const id = options.id || ''
    this.setData({ id, loading: !!id, selectForOrder: options.selectForOrder === '1' })
    if (id) this.load(id)
  },

  regionParts(text) {
    const parts = String(text || '').trim().split(/\s+/).filter(Boolean)
    if (!parts.length) return []
    if (parts.length >= 3) return parts.slice(0, 3)
    if (parts.length === 2) return [parts[0], parts[0], parts[1]]
    return [parts[0], parts[0], parts[0]]
  },

  load(id) {
    api
      .listAddresses()
      .then((list) => {
        const item = (list || []).find((a) => a.id === id)
        if (!item) {
          wx.showToast({ title: '地址不存在', icon: 'none' })
          setTimeout(() => wx.navigateBack(), 400)
          return
        }
        let phone = item.phone || ''
        if (phone.indexOf('*') >= 0) {
          const user = api.currentUser && api.currentUser()
          const accountPhone = user && user.phone ? String(user.phone) : ''
          if (accountPhone && phone.slice(0, 3) === accountPhone.slice(0, 3) && phone.slice(-4) === accountPhone.slice(-4)) {
            phone = accountPhone
          }
        }
        this.setData({
          receiver: item.receiver || '',
          phone,
          region: item.region || '',
          regionArray: this.regionParts(item.region),
          detail: item.detail || '',
          loading: false,
        })
      })
      .catch((e) => {
        this.setData({ loading: false })
        wx.showToast({ title: e.message || '加载失败', icon: 'none' })
      })
  },

  onField(e) {
    const key = e.currentTarget.dataset.key
    this.setData({ [key]: e.detail.value })
  },

  onRegionChange(e) {
    const regionArray = e.detail.value || []
    this.setData({ regionArray, region: regionArray.join(' ') })
  },

  async save() {
    if (this.data.saving) return
    const receiver = String(this.data.receiver || '').trim()
    const phone = String(this.data.phone || '').trim()
    const region = String(this.data.region || '').trim()
    const detail = String(this.data.detail || '').trim()
    if (!receiver) return wx.showToast({ title: '请输入收货人', icon: 'none' })
    if (!/^1[3-9]\d{9}$/.test(phone)) return wx.showToast({ title: '请输入正确手机号', icon: 'none' })
    if (!region) return wx.showToast({ title: '请选择所在地区', icon: 'none' })
    if (!detail) return wx.showToast({ title: '请输入详细地址', icon: 'none' })
    this.setData({ saving: true })
    try {
      const payload = { receiver, phone, region, detail }
      if (this.data.id) payload.id = this.data.id
      const saved = await api.saveAddress(payload)
      if (this.data.selectForOrder && saved && saved.id) {
        wx.setStorageSync('lumina.order.pendingAddress', saved.id)
      }
      wx.showToast({ title: '地址已保存', icon: 'success' })
      setTimeout(() => wx.navigateBack(), 500)
    } catch (e) {
      wx.showToast({ title: e.message || '保存失败', icon: 'none' })
    } finally {
      this.setData({ saving: false })
    }
  },
})
