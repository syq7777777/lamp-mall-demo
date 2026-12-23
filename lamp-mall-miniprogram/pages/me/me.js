const api = require('../../utils/api')
const navTitle = require('../../utils/nav-title')

Page({
  data: {
    user: null,
    avatar: '·',
    avatarUrl: '',
    displayName: '',
    addresses: [],
    showForm: false,
    editingId: '',
    form: { receiver: '', phone: '', region: '', detail: '' },
    saving: false,
    editingName: false,
    nameDraft: '',
    savingName: false,
    nameError: '',
    lang: 'zh',
    languages: ['中文', 'English'],
    langIndex: 0,
    orderStats: { pending: 0, shipped: 0, total: 0 },
  },

  onShow() {
    const lang = wx.getStorageSync('lumina.lang') || 'zh'
    navTitle.apply(lang)
    const user = api.currentUser()
    const displayName = user ? (user.username || (lang === 'en' && user.name === '微信用户' ? 'WeChat user' : user.name)) : ''
    const avatar = user ? (displayName.charAt(0) || '用') : '·'
    this.setData({ user, avatar, displayName, lang, langIndex: lang === 'en' ? 1 : 0, avatarUrl: '' })
    if (user) {
      this.resolveAvatar(user)
      this.load()
    }
  },

  async resolveAvatar(user) {
    const src = (user && user.avatar) || ''
    if (!src) {
      this.setData({ avatarUrl: '' })
      return
    }
    if (src.indexOf('cloud://') === 0 && wx.cloud && wx.cloud.getTempFileURL) {
      try {
        const res = await wx.cloud.getTempFileURL({ fileList: [src] })
        const first = res.fileList && res.fileList[0]
        this.setData({ avatarUrl: (first && first.tempFileURL) || '' })
        return
      } catch (e) {
        /* ignore */
      }
    }
    this.setData({ avatarUrl: src })
  },

  onLangChange(e) {
    const langIndex = Number(e.detail.value) === 1 ? 1 : 0
    const lang = langIndex === 1 ? 'en' : 'zh'
    wx.setStorageSync('lumina.lang', lang)
    const user = this.data.user
    const displayName = user ? (user.username || (lang === 'en' && user.name === '微信用户' ? 'WeChat user' : user.name)) : ''
    const avatar = user ? (displayName.charAt(0) || '用') : '·'
    this.setData({ lang, langIndex, avatar, displayName }, () => navTitle.apply(lang))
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

  startEditName() {
    if (!this.data.user) {
      this.goLogin()
      return
    }
    if (this.data.savingName) return
    this.setData({ editingName: true, nameError: '', nameDraft: this.data.user.username || this.data.user.name || '' })
  },

  onNameInput(e) {
    this.setData({ nameDraft: e.detail.value, nameError: '' })
  },

  onNameConfirm() {
    this.saveName(true)
  },

  onNameBlur() {
    this.saveName(false)
  },

  async saveName(keepEditing) {
    if (!this.data.editingName || this.data.savingName) return
    const username = (this.data.nameDraft || '').trim()
    const user = this.data.user
    if (!user) {
      this.setData({ editingName: false })
      return
    }
    if (username.length < 2 || username.length > 16) {
      const message = this.data.lang === 'en' ? 'Username must be 2-16 characters' : '用户名需要 2-16 个字符'
      this.setData(keepEditing ? { nameError: message } : { editingName: false, nameError: '' })
      return
    }
    this.setData({ savingName: true })
    try {
      const next = await api.updateProfile(username, user.avatar)
      const displayName = next.username || next.name
      this.setData({
        user: next,
        displayName,
        avatar: displayName.charAt(0) || '用',
        editingName: false,
        nameError: '',
      })
      wx.showToast({ title: this.data.lang === 'en' ? 'Username saved' : '用户名已保存', icon: 'success' })
    } catch (e) {
      const raw = (e && e.message) || ''
      const taken = raw.indexOf('占用') >= 0 || raw.indexOf('taken') >= 0
      const message = this.data.lang === 'en'
        ? (taken ? 'This username is already taken' : (raw || 'Save failed'))
        : (taken ? '该用户名已被占用' : (raw || '保存失败'))
      this.setData(keepEditing ? { nameError: message } : { editingName: false, nameError: '' })
    } finally {
      this.setData({ savingName: false })
    }
  },

  chooseAvatar() {
    const user = this.data.user
    if (!user) {
      this.goLogin()
      return
    }
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      success: async (res) => {
        const path = res.tempFiles[0] && res.tempFiles[0].tempFilePath
        if (!path) return
        let fileID = path
        if (wx.cloud && wx.cloud.uploadFile) {
          try {
            const uploaded = await wx.cloud.uploadFile({
              cloudPath: 'avatars/' + (user.id || 'user') + '-' + Date.now() + '.jpg',
              filePath: path,
            })
            fileID = uploaded.fileID
          } catch (e) {
            wx.showToast({ title: this.data.lang === 'en' ? 'Avatar upload failed' : '头像上传失败', icon: 'none' })
            return
          }
        }
        try {
          const next = await api.updateProfile(user.username || user.name, fileID)
          this.setData({ user: next, avatarUrl: path })
          wx.showToast({ title: this.data.lang === 'en' ? 'Avatar updated' : '头像已更新', icon: 'success' })
        } catch (e) {
          wx.showToast({ title: this.data.lang === 'en' ? 'Avatar save failed' : (e.message || '头像保存失败'), icon: 'none' })
        }
      },
    })
  },

  goOrders(e) {
    const tab = e.currentTarget.dataset.tab || 'all'
    wx.setStorageSync('lumina.mp.ordersTab', tab)
    wx.switchTab({ url: '/pages/orders/orders' })
  },

  openForm() {
    wx.navigateTo({ url: '/pages/address-edit/address-edit' })
  },

  editAddress(e) {
    const item = this.data.addresses[Number(e.currentTarget.dataset.index)]
    if (!item) return
    wx.navigateTo({ url: '/pages/address-edit/address-edit?id=' + encodeURIComponent(item.id) })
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
