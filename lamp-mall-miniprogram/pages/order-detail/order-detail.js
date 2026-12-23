const api = require('../../utils/api')
const navTitle = require('../../utils/nav-title')
const { localizeOrder } = require('../../utils/order-i18n')

Page({
  data: {
    id: '',
    loading: true,
    order: null,
    reviewItem: null,
    myReview: null,
    canFollowUp: false,
    followUpOpen: false,
    followUpContent: '',
    followUpImages: [],
    followUpPreviews: [],
    followUpVideos: [],
    followUpVideoPreviews: [],
    followUpSubmitting: false,
    rating: 5,
    stars: [1, 2, 3, 4, 5],
    content: '',
    images: [],
    videos: [],
    imagePreviews: [],
    videoPreviews: [],
    videoUploading: false,
    videoUploadingFrom: 0,
    followUpVideoUploadingFrom: 0,
    submitting: false,
    canEditAddress: false,
    addresses: [],
    selectedAddressId: '',
    showAddressPicker: false,
    addressSaving: false,
    lang: 'zh',
  },

  onLoad(options) {
    this.setData({ id: options.id || '', lang: wx.getStorageSync('lumina.lang') || 'zh' })
  },

  onShow() {
    navTitle.apply(wx.getStorageSync('lumina.lang') || 'zh')
    const lang = wx.getStorageSync('lumina.lang') || 'zh'
    this.setData({ lang }, () => this.load())
  },

  async load() {
    try {
      let raw = await api.getOrder(this.data.id)
      const pendingAddressId = wx.getStorageSync('lumina.order.pendingAddress')
      if (pendingAddressId && ['pending_payment', 'pending_confirm', 'pending_ship'].includes(raw.status)) {
        wx.removeStorageSync('lumina.order.pendingAddress')
        try {
          await api.updateOrderAddress(raw.id, pendingAddressId)
          raw = await api.getOrder(this.data.id)
        } catch (e) {
          wx.showToast({ title: e.message || '地址修改失败', icon: 'none' })
        }
      }
      const order = localizeOrder(raw, this.data.lang)
      order.address = order.address || { receiver: '—', phone: '', region: '', detail: '' }
      const canEditAddress = ['pending_payment', 'pending_confirm', 'pending_ship'].includes(order.status)
      let addresses = []
      if (canEditAddress) {
        try {
          addresses = await api.listAddresses()
        } catch (e) {
          addresses = []
        }
      }
      const selectedAddressId = (addresses.find((a) => a.receiver === order.address.receiver && a.phone === order.address.phone && a.region === order.address.region && a.detail === order.address.detail) || {}).id || ''
      order.items = order.items || []
      order.timeline = order.timeline || []
      if (order.ship && order.ship.voucher && order.ship.voucher.indexOf('cloud://') === 0 && wx.cloud && wx.cloud.getTempFileURL) {
        try {
          const res = await wx.cloud.getTempFileURL({ fileList: [order.ship.voucher] })
          const url = res.fileList && res.fileList[0] && res.fileList[0].tempFileURL
          if (url) order.ship.voucher = url
        } catch (e) { /* 保留 fileID */ }
      }
      const reviewItem = order.items.find((i) => !i.reviewed) || null
      const myReview = (order.reviews || [])[0] || null
      const canFollowUp = Boolean(myReview && !myReview.followUp && Date.now() - new Date(myReview.createdAt).getTime() <= 15 * 24 * 60 * 60 * 1000)
      this.setData({ order, reviewItem, myReview, canFollowUp, loading: false, canEditAddress, addresses, selectedAddressId })
    } catch (e) {
      this.setData({ loading: false })
      wx.showToast({ title: this.data.lang === 'en' ? 'Failed to load order' : (e.message || '订单读取失败'), icon: 'none' })
    }
  },

  cancel() {
    wx.showModal({
      title: this.data.lang === 'en' ? 'Cancel this order?' : '取消订单？',
      content: this.data.lang === 'en' ? 'Stock is released immediately and the order cannot be restored.' : '取消后库存立即释放，订单不可恢复。',
      confirmText: this.data.lang === 'en' ? 'Cancel order' : '取消订单',
      cancelText: this.data.lang === 'en' ? 'Keep order' : '保留订单',
      success: async (res) => {
        if (!res.confirm) return
        try {
          await api.cancelOrder(this.data.order.id)
          wx.showToast({ title: this.data.lang === 'en' ? 'Order cancelled' : '订单已取消', icon: 'success' })
          this.load()
        } catch (e) {
          wx.showToast({ title: this.data.lang === 'en' ? 'Cancel failed' : (e.message || '取消失败'), icon: 'none' })
        }
      },
    })
  },

  confirm() {
    wx.showModal({
      title: this.data.lang === 'en' ? 'Confirm receipt?' : '确认收货？',
      content: this.data.lang === 'en' ? 'The order will be completed and you can review the lamp.' : '确认后订单完成，就可以评价这盏灯了。',
      confirmText: this.data.lang === 'en' ? 'Confirm' : '确认收货',
      cancelText: this.data.lang === 'en' ? 'Not yet' : '暂不确认',
      success: async (res) => {
        if (!res.confirm) return
        try {
          await api.confirmReceipt(this.data.order.id)
          wx.showToast({ title: this.data.lang === 'en' ? 'Receipt confirmed' : '已确认收货', icon: 'success' })
          this.load()
        } catch (e) {
          wx.showToast({ title: this.data.lang === 'en' ? 'Operation failed' : (e.message || '操作失败'), icon: 'none' })
        }
      },
    })
  },

  async openAddressPicker() {
    try {
      const addresses = await api.listAddresses()
      const order = this.data.order || {}
      const address = order.address || {}
      const selectedAddressId = (addresses.find((a) => a.receiver === address.receiver && a.phone === address.phone && a.region === address.region && a.detail === address.detail) || {}).id || ''
      this.setData({ addresses, selectedAddressId, showAddressPicker: true })
    } catch (e) {
      wx.showToast({ title: e.message || '地址加载失败', icon: 'none' })
    }
  },

  closeAddressPicker() {
    this.setData({ showAddressPicker: false })
  },

  async pickOrderAddress(e) {
    if (this.data.addressSaving) return
    const addressId = e.currentTarget.dataset.id
    if (!addressId) return
    this.setData({ addressSaving: true })
    try {
      await api.updateOrderAddress(this.data.order.id, addressId)
      this.setData({ showAddressPicker: false })
      wx.showToast({ title: '收货地址已修改', icon: 'success' })
      await this.load()
    } catch (err) {
      wx.showToast({ title: err.message || '地址修改失败', icon: 'none' })
    } finally {
      this.setData({ addressSaving: false })
    }
  },

  addOrderAddress() {
    this.setData({ showAddressPicker: false })
    wx.navigateTo({ url: '/pages/address-edit/address-edit?selectForOrder=1' })
  },

  pickStar(e) {
    this.setData({ rating: Number(e.currentTarget.dataset.value) })
  },

  onContent(e) {
    this.setData({ content: e.detail.value })
  },

  async submitReview() {
    if (this.data.submitting || !this.data.reviewItem) return
    if (this.data.videoUploading) {
      wx.showToast({ title: this.data.lang === 'en' ? 'Videos are still uploading' : '视频上传中，请稍候', icon: 'none' })
      return
    }
    if (!String(this.data.content || '').trim()) {
      wx.showToast({ title: this.data.lang === 'en' ? 'Comment cannot be empty' : '不可空白评论', icon: 'none' })
      return
    }
    this.setData({ submitting: true })
    try {
      await api.submitReview({
        orderId: this.data.order.id,
        orderItemId: this.data.reviewItem.id,
        rating: this.data.rating,
        content: this.data.content,
        images: this.data.images,
        videos: this.data.videos,
      })
      wx.showToast({ title: this.data.lang === 'en' ? 'Review published' : '评价已发布', icon: 'success' })
      this.setData({ content: '', rating: 5, images: [], videos: [], imagePreviews: [], videoPreviews: [], submitting: false })
      this.load()
    } catch (e) {
      this.setData({ submitting: false })
      wx.showToast({ title: this.data.lang === 'en' ? 'Review failed' : (e.message || '评价失败'), icon: 'none' })
    }
  },

  copyNo() {
    wx.setClipboardData({ data: this.data.order.no })
  },

  previewVoucher() {
    if (this.data.order && this.data.order.ship && this.data.order.ship.voucher) {
      wx.previewImage({ urls: [this.data.order.ship.voucher] })
    }
  },

  chooseImages() {
    wx.chooseMedia({
      count: 3,
      mediaType: ['image'],
      success: async (res) => {
        const files = await this.uploadAll(res.tempFiles.map((f) => f.tempFilePath), 'image')
        if (wx.cloud && wx.cloud.uploadFile && files.some((f) => f.indexOf('cloud://') !== 0)) {
          wx.showToast({ title: this.data.lang === 'en' ? 'Image upload failed, please retry' : '图片上传失败，请重试', icon: 'none' })
          return
        }
        this.setData({
          images: this.data.images.concat(files).slice(0, 3),
          imagePreviews: this.data.imagePreviews.concat(res.tempFiles.map((f) => f.tempFilePath)).slice(0, 3),
        })
      },
    })
  },

  chooseVideos() {
    if (this.data.videoUploading) {
      wx.showToast({ title: this.data.lang === 'en' ? 'Videos are still uploading' : '视频上传中，请稍候', icon: 'none' })
      return
    }
    wx.chooseMedia({
      count: 9,
      mediaType: ['video'],
      maxDuration: 30,
      success: async (res) => {
        const paths = res.tempFiles.map((f) => f.tempFilePath)
        this.setData({
          videoPreviews: this.data.videoPreviews.concat(paths),
          videoUploading: true,
          videoUploadingFrom: this.data.videoPreviews.length,
        })
        try {
          const files = await this.uploadAll(paths, 'video')
          if (wx.cloud && wx.cloud.uploadFile && files.some((f) => f.indexOf('cloud://') !== 0)) {
            this.setData({ videoPreviews: this.data.videoPreviews.filter((p) => paths.indexOf(p) < 0) })
            wx.showToast({ title: this.data.lang === 'en' ? 'Video upload failed, please retry' : '视频上传失败，请重试', icon: 'none' })
            return
          }
          this.setData({ videos: this.data.videos.concat(files) })
        } finally {
          this.setData({ videoUploading: false })
        }
      },
    })
  },

  async uploadAll(paths, type) {
    const out = []
    for (let i = 0; i < paths.length; i += 1) {
      const path = paths[i]
      if (!wx.cloud || !wx.cloud.uploadFile) {
        out.push(path)
        continue
      }
      try {
        const ext = (path.match(/\.(\w+)$/) || [])[1] || (type === 'video' ? 'mp4' : 'jpg')
        const res = await wx.cloud.uploadFile({
          cloudPath: `reviews/${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}.${ext}`,
          filePath: path,
        })
        out.push(res.fileID)
      } catch (e) {
        out.push(path)
      }
    }
    return out
  },

  goContact() {
    wx.navigateTo({ url: '/pages/contact/contact' })
  },

  removeMedia(e) {
    const { type, index } = e.currentTarget.dataset
    const key = type === 'video' ? 'videos' : 'images'
    const previewKey = type === 'video' ? 'videoPreviews' : 'imagePreviews'
    this.setData({
      [key]: this.data[key].filter((_, i) => i !== Number(index)),
      [previewKey]: this.data[previewKey].filter((_, i) => i !== Number(index)),
    })
  },

  toggleFollowUp() {
    this.setData({ followUpOpen: !this.data.followUpOpen })
  },

  onFollowUpContent(e) {
    this.setData({ followUpContent: e.detail.value })
  },

  async chooseFollowUpImages() {
    wx.chooseMedia({
      count: 3,
      mediaType: ['image'],
      success: async (res) => {
        const paths = res.tempFiles.map((f) => f.tempFilePath)
        try {
          const uploaded = await this.uploadAll(paths, 'image')
          this.setData({
            followUpImages: this.data.followUpImages.concat(uploaded).slice(0, 3),
            followUpPreviews: this.data.followUpPreviews.concat(paths).slice(0, 3),
          })
        } catch (e) {
          wx.showToast({ title: this.data.lang === 'en' ? 'Upload failed' : '上传失败', icon: 'none' })
        }
      },
    })
  },

  async chooseFollowUpVideos() {
    if (this.data.videoUploading) {
      wx.showToast({ title: this.data.lang === 'en' ? 'Videos are still uploading' : '视频上传中，请稍候', icon: 'none' })
      return
    }
    wx.chooseMedia({
      count: 9,
      mediaType: ['video'],
      success: async (res) => {
        const paths = res.tempFiles.map((f) => f.tempFilePath)
        this.setData({
          followUpVideoPreviews: this.data.followUpVideoPreviews.concat(paths),
          videoUploading: true,
          followUpVideoUploadingFrom: this.data.followUpVideoPreviews.length,
        })
        try {
          const uploaded = await this.uploadAll(paths, 'video')
          if (wx.cloud && wx.cloud.uploadFile && uploaded.some((f) => f.indexOf('cloud://') !== 0)) {
            this.setData({ followUpVideoPreviews: this.data.followUpVideoPreviews.filter((p) => paths.indexOf(p) < 0) })
            wx.showToast({ title: this.data.lang === 'en' ? 'Upload failed' : '上传失败', icon: 'none' })
            return
          }
          this.setData({ followUpVideos: this.data.followUpVideos.concat(uploaded) })
        } catch (e) {
          this.setData({ followUpVideoPreviews: this.data.followUpVideoPreviews.filter((p) => paths.indexOf(p) < 0) })
          wx.showToast({ title: this.data.lang === 'en' ? 'Upload failed' : '上传失败', icon: 'none' })
        } finally {
          this.setData({ videoUploading: false })
        }
      },
    })
  },

  removeFollowUpVideo(e) {
    const index = Number(e.currentTarget.dataset.index)
    this.setData({
      followUpVideos: this.data.followUpVideos.filter((_, i) => i !== index),
      followUpVideoPreviews: this.data.followUpVideoPreviews.filter((_, i) => i !== index),
    })
  },

  removeFollowUpImage(e) {
    const index = Number(e.currentTarget.dataset.index)
    this.setData({
      followUpImages: this.data.followUpImages.filter((_, i) => i !== index),
      followUpPreviews: this.data.followUpPreviews.filter((_, i) => i !== index),
    })
  },

  previewFollowUpImage(e) {
    const src = e.currentTarget.dataset.src
    const urls = (this.data.myReview && this.data.myReview.followUp && this.data.myReview.followUp.images) || []
    if (src) wx.previewImage({ current: src, urls: urls.length ? urls : [src] })
  },

  async submitFollowUp() {
    if (this.data.followUpSubmitting) return
    if (this.data.videoUploading) {
      wx.showToast({ title: this.data.lang === 'en' ? 'Videos are still uploading' : '视频上传中，请稍候', icon: 'none' })
      return
    }
    const content = this.data.followUpContent.trim()
    if (!content) {
      wx.showToast({ title: this.data.lang === 'en' ? 'Comment cannot be empty' : '不可空白评论', icon: 'none' })
      return
    }
    if (!this.data.myReview || !this.data.myReview.id) return
    this.setData({ followUpSubmitting: true })
    try {
      await api.followUpReview(this.data.myReview.id, {
        content,
        images: this.data.followUpImages,
        videos: this.data.followUpVideos,
      })
      wx.showToast({ title: this.data.lang === 'en' ? 'Follow-up published' : '追评已发布', icon: 'success' })
      this.setData({
        followUpOpen: false,
        followUpContent: '',
        followUpImages: [],
        followUpPreviews: [],
        followUpVideos: [],
        followUpVideoPreviews: [],
        followUpSubmitting: false,
      })
      this.load()
    } catch (e) {
      this.setData({ followUpSubmitting: false })
      wx.showToast({ title: this.data.lang === 'en' ? 'Follow-up failed' : (e.message || '追评失败'), icon: 'none' })
    }
  },

  previewMyReviewImage(e) {
    const src = e.currentTarget.dataset.src
    const urls = (this.data.myReview && this.data.myReview.images) || []
    if (!src) return
    wx.previewImage({ current: src, urls: urls.length ? urls : [src] })
  },

  goProduct(e) {
    const id = e.currentTarget.dataset.id
    if (!id) return
    wx.navigateTo({ url: '/pages/product/product?id=' + id })
  },

  goOrders() {
    wx.switchTab({ url: '/pages/orders/orders' })
  },
})
