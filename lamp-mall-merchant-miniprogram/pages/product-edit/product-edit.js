const api = require('../../utils/api')

const CATEGORIES = [
  { value: 'pendant', label: '吊灯' },
  { value: 'ceiling', label: '吸顶灯' },
  { value: 'floor', label: '落地灯' },
  { value: 'table', label: '台灯' },
  { value: 'wall', label: '壁灯' },
  { value: 'spot', label: '射灯 / 筒灯' },
  { value: 'strip', label: '氛围灯' },
  { value: 'outdoor', label: '户外灯' },
]
const SPACES = ['客厅', '卧室', '餐厅', '书房', '玄关', '户外']
const STYLES = ['现代简约', '轻奢', '中古', '北欧', '日式', '工业']
const STATUSES = [
  { value: 'pending', label: '待审核' },
  { value: 'on_sale', label: '在售' },
  { value: 'off_sale', label: '已下架' },
  { value: 'draft', label: '草稿' },
]

function emptySku() {
  return { key: Date.now() + Math.random(), id: '', label: '', power: '', color: '', colorTemp: '', size: '', material: '', image: '' }
}

Page({
  data: {
    id: '',
    isNew: true,
    saving: false,
    categories: CATEGORIES,
    spaces: SPACES,
    styles: STYLES,
    statuses: STATUSES,
    categoryIndex: 0,
    spaceIndex: 0,
    styleIndex: 0,
    statusIndex: 0,
    form: {
      title: '',
      subtitle: '',
      brand: '',
      serviceWechatId: '',
      serviceQrImage: '',
      description: '',
      imagesText: '',
      featuresText: '',
      status: 'pending',
    },
    skus: [emptySku()],
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ id: options.id, isNew: false })
      wx.setNavigationBarTitle({ title: '编辑商品' })
      this.load(options.id)
    } else {
      this.setData({ isNew: true })
      wx.setNavigationBarTitle({ title: '新增商品' })
    }
  },

  load(id) {
    api
      .productDetail(id)
      .then((data) => {
        const spu = data.spu
        const categoryIndex = Math.max(0, CATEGORIES.findIndex((x) => x.value === spu.categoryId))
        const spaceIndex = Math.max(0, SPACES.indexOf(spu.space))
        const styleIndex = Math.max(0, STYLES.indexOf(spu.style))
        const normalizedStatus = spu.status === 'off_shelf' ? 'off_sale' : spu.status
        const statusIndex = Math.max(0, STATUSES.findIndex((x) => x.value === normalizedStatus))
        this.setData({
          categoryIndex,
          spaceIndex,
          styleIndex,
          statusIndex,
          form: {
            title: spu.title || '',
            subtitle: spu.subtitle || '',
            brand: spu.brand || '',
            serviceWechatId: spu.serviceWechatId || '',
            serviceQrImage: spu.serviceQrImage || '',
            description: spu.description || '',
            imagesText: (spu.images || []).join('\n'),
            featuresText: (spu.features || []).join('\n'),
            status: normalizedStatus || 'on_sale',
          },
          skus: (spu.skus || []).map((sku, index) => ({
            key: index,
            id: sku.id,
            label: sku.label || '',
            power: (sku.spec && sku.spec.power) || '',
            color: (sku.spec && sku.spec.color) || '',
            colorTemp: (sku.spec && sku.spec.colorTemp) || '',
            size: (sku.spec && sku.spec.size) || '',
            material: (sku.spec && sku.spec.material) || '',
            image: sku.image || '',
          })),
        })
      })
      .catch((e) => wx.showToast({ title: e.message || '加载失败', icon: 'none' }))
  },

  onField(e) {
    const field = e.currentTarget.dataset.field
    this.setData({ ['form.' + field]: e.detail.value })
  },

  onCategory(e) {
    const index = Number(e.detail.value)
    this.setData({ categoryIndex: index, 'form.categoryId': CATEGORIES[index].value })
  },

  onSpace(e) {
    const index = Number(e.detail.value)
    this.setData({ spaceIndex: index, 'form.space': SPACES[index] })
  },

  onStyle(e) {
    const index = Number(e.detail.value)
    this.setData({ styleIndex: index, 'form.style': STYLES[index] })
  },

  onStatus(e) {
    const index = Number(e.detail.value)
    this.setData({ statusIndex: index, 'form.status': STATUSES[index].value })
  },

  chooseImages() {
    wx.chooseMedia({
      count: 6,
      mediaType: ['image'],
      success: async (res) => {
        const paths = []
        for (let i = 0; i < res.tempFiles.length; i += 1) {
          const path = res.tempFiles[i].tempFilePath
          if (!wx.cloud || !wx.cloud.uploadFile) {
            paths.push(path)
            continue
          }
          try {
            const uploaded = await wx.cloud.uploadFile({
              cloudPath: `products/${Date.now()}-${i}.jpg`,
              filePath: path,
            })
            paths.push(uploaded.fileID)
          } catch (e) {
            paths.push(path)
          }
        }
        const merged = (this.data.form.imagesText ? this.data.form.imagesText.split('\n') : []).concat(paths).slice(0, 6)
        this.setData({ 'form.imagesText': merged.join('\n') })
      },
    })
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
              cloudPath: 'service-qr/' + Date.now() + '.jpg',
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

  onSkuField(e) {    const index = Number(e.currentTarget.dataset.index)
    const field = e.currentTarget.dataset.field
    this.setData({ ['skus[' + index + '].' + field]: e.detail.value })
  },

  addSku() {
    this.setData({ skus: this.data.skus.concat(emptySku()) })
  },

  removeSku(e) {
    const index = Number(e.currentTarget.dataset.index)
    if (this.data.skus.length <= 1) {
      wx.showToast({ title: '至少保留一个 SKU', icon: 'none' })
      return
    }
    this.setData({ skus: this.data.skus.filter((_, i) => i !== index) })
  },

  async save() {
    if (this.data.saving) return
    const form = this.data.form
    if (!form.title.trim()) {
      wx.showToast({ title: '请填写商品名称', icon: 'none' })
      return
    }
    if (!this.data.id && !form.serviceWechatId.trim()) {
      wx.showToast({ title: '请填写客服微信号', icon: 'none' })
      return
    }
    this.setData({ saving: true })
    try {
      await api.saveProduct({
        id: this.data.id,
        title: form.title,
        subtitle: form.subtitle,
        brand: form.brand,
        serviceWechatId: form.serviceWechatId.trim(),
        serviceQrImage: form.serviceQrImage,
        categoryId: CATEGORIES[this.data.categoryIndex].value,
        space: SPACES[this.data.spaceIndex],
        style: STYLES[this.data.styleIndex],
        description: form.description,
        status: STATUSES[this.data.statusIndex].value,
        images: form.imagesText.split(/[\n,，]/).map((x) => x.trim()).filter(Boolean),
        features: form.featuresText.split('\n').map((x) => x.trim()).filter(Boolean),
        skus: this.data.skus.map((sku) => ({
          id: sku.id,
          label: sku.label,
          spec: {
            power: sku.power,
            color: sku.color,
            colorTemp: sku.colorTemp,
            size: sku.size,
            material: sku.material,
          },
          image: sku.image || '',
        })),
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
