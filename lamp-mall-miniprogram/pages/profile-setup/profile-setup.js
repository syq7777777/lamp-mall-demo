const api = require('../../utils/api')

Page({
  data: {
    name: '',
    avatarPath: '',
    avatarUrl: '',
    busy: false,
    error: '',
    lang: 'zh',
  },

  onLoad() {
    const user = api.currentUser()
    if (!user) {
      wx.redirectTo({ url: '/pages/login/login' })
      return
    }
    const lang = wx.getStorageSync('lumina.lang') || 'zh'
    this.setData({ lang, name: user.username || '' })
  },

  onName(e) {
    this.setData({ name: e.detail.value, error: '' })
  },

  onChooseAvatar(e) {
    const url = e.detail && e.detail.avatarUrl
    if (!url) return
    this.setData({ avatarPath: url, avatarUrl: url, error: '' })
  },

  async submit() {
    if (this.data.busy) return
    const user = api.currentUser()
    if (!user) {
      wx.redirectTo({ url: '/pages/login/login' })
      return
    }
    const name = String(this.data.name || '').trim()
    if (name.length < 2 || name.length > 16) {
      this.setData({ error: this.data.lang === 'en' ? 'Name must be 2–16 characters' : '昵称需要 2–16 个字' })
      return
    }
    if (!this.data.avatarPath) {
      this.setData({ error: this.data.lang === 'en' ? 'Please choose an avatar' : '请先选择头像' })
      return
    }
    this.setData({ busy: true, error: '' })
    wx.showLoading({ title: this.data.lang === 'en' ? 'Saving…' : '保存中…' })
    try {
      let avatar = user.avatar || ''
      const path = this.data.avatarPath
      if (path.indexOf('cloud://') !== 0 && path.indexOf('http') !== 0) {
        if (!wx.cloud || !wx.cloud.uploadFile) throw new Error(this.data.lang === 'en' ? 'Cloud storage is unavailable' : '云存储不可用')
        const uploaded = await wx.cloud.uploadFile({
          cloudPath: 'avatars/' + (user.id || 'user') + '-' + Date.now() + '.jpg',
          filePath: path,
        })
        avatar = uploaded.fileID
      } else {
        avatar = path
      }
      await api.updateProfile(name, avatar)
      wx.hideLoading()
      wx.reLaunch({ url: '/pages/index/index' })
    } catch (e) {
      wx.hideLoading()
      this.setData({ busy: false, error: e.message || (this.data.lang === 'en' ? 'Save failed' : '保存失败') })
    }
  },
})
