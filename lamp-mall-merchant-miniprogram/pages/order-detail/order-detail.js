const api = require('../../utils/api')

Page({
  data: {
    id: '',
    loading: true,
    order: null,
    panel: '',
    reason: '',
    carrier: '',
    trackingNo: '',
    voucher: '',
    busy: false,
  },

  onLoad(options) {
    this.setData({ id: options.id || '' })
  },

  onShow() {
    if (this.data.id) this.load()
  },

  load() {
    api
      .orderDetail(this.data.id)
      .then(async (order) => {
        order.address = order.address || { receiver: '—', phone: '', region: '', detail: '' }
        order.items = order.items || []
        order.timeline = order.timeline || []
        if (order.ship && order.ship.voucher && order.ship.voucher.indexOf('cloud://') === 0 && wx.cloud && wx.cloud.getTempFileURL) {
          try {
            const res = await wx.cloud.getTempFileURL({ fileList: [order.ship.voucher] })
            const url = res.fileList && res.fileList[0] && res.fileList[0].tempFileURL
            if (url) order.ship.voucher = url
          } catch (e) {
            // 保留云文件 ID
          }
        }
        this.setData({ order, loading: false })
      })
      .catch((e) => {
        this.setData({ loading: false })
        wx.showToast({ title: e.message || '订单读取失败', icon: 'none' })
      })
  },

  callCustomer() {
    const phone = this.data.order && this.data.order.address && this.data.order.address.phone
    if (phone) wx.makePhoneCall({ phoneNumber: phone })
  },

  previewVoucher() {
    if (this.data.order && this.data.order.ship && this.data.order.ship.voucher) {
      wx.previewImage({ urls: [this.data.order.ship.voucher] })
    }
  },

  noop() {},

  confirm() {
    wx.showModal({
      title: '确认接单？',
      content: '确认后订单进入待发货，请尽快安排物流。',
      success: (res) => {
        if (!res.confirm) return
        this.setData({ busy: true })
        api
          .confirmOrder(this.data.id)
          .then(() => {
            wx.showToast({ title: '已确认订单', icon: 'success' })
            this.setData({ busy: false })
            this.load()
          })
          .catch((e) => {
            this.setData({ busy: false })
            wx.showToast({ title: e.message || '操作失败', icon: 'none' })
          })
      },
    })
  },

  openPanel(e) {
    this.setData({ panel: e.currentTarget.dataset.panel })
  },

  closePanel() {
    this.setData({ panel: '' })
  },

  onReason(e) {
    this.setData({ reason: e.detail.value })
  },

  onCarrier(e) {
    this.setData({ carrier: e.detail.value })
  },

  onTracking(e) {
    this.setData({ trackingNo: e.detail.value })
  },

  chooseVoucher() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      success: async (res) => {
        const path = res.tempFiles[0].tempFilePath
        if (!wx.cloud || !wx.cloud.uploadFile) {
          this.setData({ voucher: path })
          return
        }
        try {
          const uploaded = await wx.cloud.uploadFile({
            cloudPath: `shipments/${Date.now()}-${Math.random().toString(36).slice(2, 6)}.jpg`,
            filePath: path,
          })
          this.setData({ voucher: uploaded.fileID })
        } catch (e) {
          this.setData({ voucher: path })
        }
      },
    })
  },

  submitReject() {
    if (!this.data.reason.trim()) {
      wx.showToast({ title: '请填写拒绝原因', icon: 'none' })
      return
    }
    this.setData({ busy: true })
    api
      .rejectOrder(this.data.id, this.data.reason)
      .then(() => {
        wx.showToast({ title: '已拒绝订单', icon: 'success' })
        this.setData({ busy: false, panel: '' })
        this.load()
      })
      .catch((e) => {
        this.setData({ busy: false })
        wx.showToast({ title: e.message || '操作失败', icon: 'none' })
      })
  },

  submitShip() {
    if (!this.data.carrier.trim() || !this.data.trackingNo.trim()) {
      wx.showToast({ title: '请填写物流公司与运单号', icon: 'none' })
      return
    }
    this.setData({ busy: true })
    api
      .shipOrder(this.data.id, this.data.carrier, this.data.trackingNo, this.data.voucher)
      .then(() => {
        wx.showToast({ title: '发货成功', icon: 'success' })
        this.setData({ busy: false, panel: '' })
        this.load()
      })
      .catch((e) => {
        this.setData({ busy: false })
        wx.showToast({ title: e.message || '操作失败', icon: 'none' })
      })
  },

  callCustomer() {
    const phone = this.data.order && this.data.order.address.phone
    if (phone) wx.makePhoneCall({ phoneNumber: phone, fail: () => {} })
  },
})
