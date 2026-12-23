const api = require('../../utils/api')

const STATUSES = [
  { value: 'active', label: '生效中' },
  { value: 'pending_review', label: '提交审核' },
  { value: 'paused', label: '暂停' },
]

function today(offset) {
  const d = new Date(Date.now() + (offset || 0) * 86400000)
  return d.toISOString().slice(0, 10)
}

Page({
  data: {
    id: '',
    spuId: '',
    skuId: '',
    spuTitle: '',
    skuLabel: '',
    saving: false,
    loadedStock: null,
    statuses: STATUSES,
    statusIndex: 1,
    imagePreview: '',
    serviceQrPreview: '',
    form: {
      price: '',
      stock: '',
      unit: '件',
      validFrom: today(0),
      validTo: today(30),
      status: 'pending_review',
      note: '',
      image: '',
      serviceWechatId: '',
      serviceQrImage: '',
    },
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ id: options.id })
      wx.setNavigationBarTitle({ title: '编辑报价' })
      this.load(options.id)
    } else {
      wx.setNavigationBarTitle({ title: '新增报价' })
      this.setData({
        spuId: options.spuId || '',
        skuId: options.skuId || '',
        spuTitle: decodeURIComponent(options.spuTitle || ''),
        skuLabel: decodeURIComponent(options.skuLabel || ''),
      })
    }
  },

  load(id) {
    api
      .offerDetail(id)
      .then((data) => {
        const offer = data.offer
        const targetStatus = ['active', 'pending_review', 'paused'].indexOf(offer.status) >= 0
          ? offer.status
          : 'pending_review'
        const statusIndex = Math.max(0, STATUSES.findIndex((x) => x.value === targetStatus))
        this.setData({
          spuId: offer.spuId,
          skuId: offer.skuId,
          spuTitle: (data.spu && data.spu.title) || '',
          skuLabel: (data.sku && data.sku.label) || '',
          statusIndex,
          imagePreview: offer.image || '',
          loadedStock: Number(offer.stock || 0),
          form: {
            price: String(offer.price || ''),
            stock: String(offer.stock || 0),
            unit: offer.unit === '个' ? '个' : '件',
            validFrom: offer.validFrom || today(0),
            validTo: offer.validTo || today(30),
            status: targetStatus,
            note: offer.note || '',
            image: offer.image || '',
            serviceWechatId: offer.serviceWechatId || '',
            serviceQrImage: offer.serviceQrImage || '',
          },
        })
        this.resolveImage(offer.image)
        if (offer.serviceQrImage) this.resolveServicePreview(offer.serviceQrImage)
      })
      .catch((e) => wx.showToast({ title: e.message || '加载失败', icon: 'none' }))
  },

  onField(e) {
    this.setData({ ['form.' + e.currentTarget.dataset.field]: e.detail.value })
  },

  pickUnit(e) {
    this.setData({ 'form.unit': e.currentTarget.dataset.unit === '个' ? '个' : '件' })
  },

  async resolveImage(src) {
    if (!src || src.indexOf('cloud://') !== 0 || !wx.cloud || !wx.cloud.getTempFileURL) return
    try {
      const res = await wx.cloud.getTempFileURL({ fileList: [src] })
      const url = res.fileList && res.fileList[0] && res.fileList[0].tempFileURL
      if (url) this.setData({ imagePreview: url })
    } catch (e) {
      // 保留云文件 ID
    }
  },

  async resolveServicePreview(src) {
    if (!src || src.indexOf('cloud://') !== 0 || !wx.cloud || !wx.cloud.getTempFileURL) {
      this.setData({ serviceQrPreview: src || '' })
      return
    }
    try {
      const res = await wx.cloud.getTempFileURL({ fileList: [src] })
      const url = res.fileList && res.fileList[0] && res.fileList[0].tempFileURL
      this.setData({ serviceQrPreview: url || src })
    } catch (e) {
      this.setData({ serviceQrPreview: src })
    }
  },

  chooseServiceQr() {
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
              cloudPath: 'offers/service-qr-' + Date.now() + '.jpg',
              filePath: path,
            })
            fileID = uploaded.fileID
          } catch (e) {
            fileID = path
          }
        }
        this.setData({ 'form.serviceQrImage': fileID, serviceQrPreview: path })
      },
    })
  },

  onFrom(e) {
    this.setData({ 'form.validFrom': e.detail.value })
  },

  onTo(e) {
    this.setData({ 'form.validTo': e.detail.value })
  },

  onStatus(e) {
    const index = Number(e.detail.value)
    this.setData({ statusIndex: index, 'form.status': STATUSES[index].value })
  },

  chooseImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      success: async (res) => {
        const path = res.tempFiles[0].tempFilePath
        if (!wx.cloud || !wx.cloud.uploadFile) {
          this.setData({ 'form.image': path })
          return
        }
        try {
          const uploaded = await wx.cloud.uploadFile({
            cloudPath: `offers/${Date.now()}-${Math.random().toString(36).slice(2, 6)}.jpg`,
            filePath: path,
          })
          this.setData({ 'form.image': uploaded.fileID, imagePreview: path })
        } catch (e) {
          this.setData({ 'form.image': path, imagePreview: path })
        }
      },
    })
  },

  async save() {
    if (this.data.saving) return
    if (this.data.id && this.data.loadedStock === null) {
      wx.showToast({ title: '请先加载当前报价', icon: 'none' })
      return
    }
    const form = this.data.form
    this.setData({ saving: true })
    try {
      await api.saveOffer({
        id: this.data.id,
        spuId: this.data.spuId,
        skuId: this.data.skuId,
        price: Number(form.price),
        stock: Number(form.stock),
        unit: form.unit === '个' ? '个' : '件',
        expectedStock: this.data.loadedStock,
        validFrom: form.validFrom,
        validTo: form.validTo,
        status: STATUSES[this.data.statusIndex].value,
        note: form.note || '',
        image: form.image || '',
        serviceWechatId: (form.serviceWechatId || '').trim(),
        serviceQrImage: form.serviceQrImage || '',
      })
      wx.showToast({ title: '已保存', icon: 'success' })
      setTimeout(() => wx.navigateBack(), 500)
    } catch (e) {
      wx.showToast({ title: e.message || '保存失败', icon: 'none' })
    } finally {
      this.setData({ saving: false })
    }
  },
})
