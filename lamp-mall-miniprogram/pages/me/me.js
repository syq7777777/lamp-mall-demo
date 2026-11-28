const api = require('../../utils/api')
const navTitle = require('../../utils/nav-title')

Page({
  data: {
    user: null,
    avatar: '·',
    addresses: [],
    showForm: false,
    editingId: '',
    form: { receiver: '', phone: '', region: '', detail: '' },
    saving: false,
    showName: false,
    nameInput: '',
    lang: 'zh',
    orderStats: { pending: 0, shipped: 0, total: 0 },
  },

  onShow() {
    const lang = wx.getStorageSync('lumina.lang') || 'zh'
    navTitle.apply(lang)
    const user = api.currentUser()
    const avatar = user ? (lang === 'en' && user.name === '微信用户' ? 'W' : user.name.charAt(0)) : '·'
    this.setData({ user, avatar, lang })
    if (user) this.load()
  },

  switchLang() {
    const lang = this.data.lang === 'en' ? 'zh' : 'en'
    wx.setStorageSync('lumina.lang', lang)
    const user = this.data.user
    const avatar = user ? (lang === 'en' && user.name === '微信用户' ? 'W' : user.name.charAt(0)) : '·'
    this.setData({ lang, avatar }, () => navTitle.apply(lang))
    if (this.getTabBar && this.getTabBar()) this.getTabBar().refresh()
  },

  async load() {
    try {
      const [addresses, orders] = await Promise.all([api.listAddresses(), api.listOrders()])
      this.setData({
        addresses,
        orderStats: {
          total: orders.length,
          pending: orders.filter((o) => o.status === 'pending_ship').length,
          shipped: orders.filter((o) => o.status === 'shipped').length,
        },
      })
    } catch (e) {
      wx.showToast({ title: this.data.lang === 'en' ? 'Failed to load' : (e.message || '加载失败'), icon: 'none' })
    }
  },

  goLogin() {
    wx.navigateTo({ url: '/pages/login/login' })
  },

  editName() {
    this.setData({ showName: true, nameInput: (this.data.user && this.data.user.username) || '' })
  },

  onNameInput(e) {
    this.setData({ nameInput: e.detail.value })
  },

  async saveName() {
    const username = (this.data.nameInput || '').trim()
    if (username.length < 2) return wx.showToast({ title: this.data.lang === 'en' ? 'Username must be at least 2 characters' : '用户名至少 2 个字符', icon: 'none' })
    try {
      const user = await api.updateProfile(username)
      this.setData({ user, showName: false })
      wx.showToast({ title: this.data.lang === 'en' ? 'Username saved' : '用户名已保存', icon: 'success' })
    } catch (e) {
      wx.showToast({ title: this.data.lang === 'en' ? 'Save failed' : (e.message || '保存失败'), icon: 'none' })
    }
  },

  goOrders(e) {
    const tab = e.currentTarget.dataset.tab || 'all'
    wx.setStorageSync('lumina.mp.ordersTab', tab)
    wx.switchTab({ url: '/pages/orders/orders' })
  },

  openForm() {
    this.setData({
      showForm: true,
      editingId: '',
      form: { receiver: '', phone: '', region: '', detail: '' },
    })
  },

  editAddress(e) {
    const item = this.data.addresses[Number(e.currentTarget.dataset.index)]
    if (!item) return
    this.setData({
      showForm: true,
      editingId: item.id,
      form: {
        receiver: item.receiver,
        phone: item.phone,
        region: item.region,
        detail: item.detail,
      },
    })
  },

  closeForm() {
    this.setData({ showForm: false, editingId: '' })
  },

  onField(e) {
    const key = e.currentTarget.dataset.key
    const form = Object.assign({}, this.data.form)
    form[key] = e.detail.value
    this.setData({ form })
  },

  async saveAddress() {
    if (this.data.saving) return
    this.setData({ saving: true })
    try {
      const payload = Object.assign({}, this.data.form)
      if (this.data.editingId) payload.id = this.data.editingId
      await api.saveAddress(payload)
      wx.showToast({ title: this.data.lang === 'en' ? 'Address saved' : '地址已保存', icon: 'success' })
      this.setData({ showForm: false, editingId: '' })
      this.load()
    } catch (e) {
      wx.showToast({ title: this.data.lang === 'en' ? 'Save failed' : (e.message || '保存失败'), icon: 'none' })
    } finally {
      this.setData({ saving: false })
    }
  },

  removeAddress(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: this.data.lang === 'en' ? 'Delete this address?' : '删除地址？',
      content: this.data.lang === 'en' ? 'Existing order delivery records will not be affected.' : '删除后不影响历史订单的收货信息。',
      confirmText: this.data.lang === 'en' ? 'Delete' : '删除',
      cancelText: this.data.lang === 'en' ? 'Cancel' : '取消',
      success: async (res) => {
        if (!res.confirm) return
        try {
          await api.removeAddress(id)
          this.load()
        } catch (err) {
          wx.showToast({ title: this.data.lang === 'en' ? 'Delete failed' : (err.message || '删除失败'), icon: 'none' })
        }
      },
    })
  },

  setDefault(e) {
    const item = this.data.addresses[Number(e.currentTarget.dataset.index)]
    if (!item) return
    api
      .saveAddress({
        id: item.id,
        receiver: item.receiver,
        phone: item.phone,
        region: item.region,
        detail: item.detail,
        isDefault: true,
      })
      .then(() => this.load())
      .catch((err) => wx.showToast({ title: this.data.lang === 'en' ? 'Update failed' : (err.message || '设置失败'), icon: 'none' }))
  },

  reset() {
    wx.showModal({
      title: this.data.lang === 'en' ? 'Reset demo data?' : '重置演示数据？',
      content: this.data.lang === 'en' ? 'This restores seed products, quotes and orders, and signs you out.' : '会恢复初始商品、报价与订单，并退出登录。',
      confirmText: this.data.lang === 'en' ? 'Reset' : '重置',
      cancelText: this.data.lang === 'en' ? 'Cancel' : '取消',
      success: (res) => {
        if (!res.confirm) return
        api.resetDemoData()
        this.setData({ user: null, avatar: '·', addresses: [], showForm: false })
        wx.showToast({ title: this.data.lang === 'en' ? 'Reset to demo data' : '已重置', icon: 'success' })
      },
    })
  },

  logout() {
    api.logout().then(() => {
      this.setData({ user: null, avatar: '·', addresses: [], showForm: false })
      wx.showToast({ title: this.data.lang === 'en' ? 'Signed out' : '已退出登录', icon: 'none' })
    })
  },

  goHome() {
    wx.switchTab({ url: '/pages/index/index' })
  },
})
