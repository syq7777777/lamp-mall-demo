const api = require('../../utils/api')
const cloud = require('../../utils/cloud')

const QUALIFICATION_DRAFT_KEY = 'lumina.merchant.qualification.draft.v1'

Page({
  data: {
    saving: false,
    form: {
      shopName: '',
      legalPerson: '',
      licenseNo: '',
      contactPhone: '',
      address: '',
      licenseImage: '',
    },
    licenseImageUrl: '',
    uploading: false,
    loaded: false,
  },

  onShow() {
    if (this.data.loaded) return
    this.loadQualification()
  },

  loadQualification() {
    api
      .qualification()
      .then((merchant) => {
        const licenseImage = merchant.licenseImage && merchant.licenseImage !== 'business-license' ? merchant.licenseImage : ''
        const serverForm = {
          shopName: merchant.shopName || merchant.brand || '',
          legalPerson: merchant.legalPerson || merchant.contactName || '',
          licenseNo: merchant.licenseNo || '',
          contactPhone: merchant.contactPhone || '',
          address: merchant.address || '',
          licenseImage,
        }
        let draft = null
        try {
          draft = wx.getStorageSync(QUALIFICATION_DRAFT_KEY) || null
        } catch (e) {
          draft = null
        }
        const form = draft ? Object.assign({}, serverForm, draft) : serverForm
        this.setData({ form, loaded: true })
        this.resolveLicenseImage(form.licenseImage)
        this.resolveLicenseImage(licenseImage)
      })
      .catch((e) => wx.showToast({ title: e.message || '加载失败', icon: 'none' }))
  },

  async resolveLicenseImage(src) {
    if (!src) return
    if (src.indexOf('cloud://') === 0) {
      try {
        const instance = await cloud.init()
        const res = await instance.getTempFileURL({ fileList: [src] })
        const first = res.fileList && res.fileList[0]
        if (first && first.tempFileURL) this.setData({ licenseImageUrl: first.tempFileURL })
      } catch (e) {
        /* ignore */
      }
      return
    }
    this.setData({ licenseImageUrl: src })
  },

  chooseLicense() {
    if (this.data.uploading) return
    this.persistDraft()
    const choose = wx.chooseMedia
      ? (opts) => wx.chooseMedia({ count: 1, mediaType: ['image'], sourceType: ['album', 'camera'], ...opts })
      : (opts) => wx.chooseImage({ count: 1, sourceType: ['album', 'camera'], ...opts })
    choose({
      success: async (res) => {
        const file = wx.chooseMedia ? res.tempFiles && res.tempFiles[0] : null
        const path = wx.chooseMedia ? (file && file.tempFilePath) : (res.tempFilePaths && res.tempFilePaths[0])
        if (!path) return
        this.setData({ uploading: true })
        try {
          const instance = await cloud.init()
          const uploaded = await Promise.race([
            instance.uploadFile({
              cloudPath: 'licenses/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg',
              filePath: path,
            }),
            new Promise((_, reject) => setTimeout(() => reject(new Error('图片上传超时，请重试')), 30000)),
          ])
          this.setData({
            'form.licenseImage': uploaded.fileID,
            licenseImageUrl: path,
          }, () => this.persistDraft())
          wx.showToast({ title: '营业执照已上传', icon: 'success' })
        } catch (e) {
          wx.showToast({ title: e.message || '图片上传失败', icon: 'none' })
        } finally {
          this.setData({ uploading: false })
        }
      },
    })
  },

  persistDraft() {
    try {
      wx.setStorageSync(QUALIFICATION_DRAFT_KEY, this.data.form)
    } catch (e) {
      /* ignore */
    }
  },

  onField(e) {
    this.setData({ ['form.' + e.currentTarget.dataset.field]: e.detail.value }, () => this.persistDraft())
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
    if (!f.licenseImage) {
      wx.showToast({ title: '请上传营业执照图片', icon: 'none' })
      return
    }
    this.setData({ saving: true })
    try {
      try { wx.removeStorageSync(QUALIFICATION_DRAFT_KEY) } catch (e) { /* ignore */ }
      const saved = await api.saveQualification({
        shopName: f.shopName.trim(),
        legalPerson: f.legalPerson.trim(),
        licenseNo: f.licenseNo.trim(),
        contactPhone: f.contactPhone.trim(),
        address: f.address.trim(),
        licenseImage: f.licenseImage,
        brand: f.shopName.trim(),
        contactName: f.legalPerson.trim(),
      })
      cloud.updateMerchantCache({
        merchantName: saved.shopName || saved.brand || f.shopName.trim(),
        brand: saved.brand || f.shopName.trim(),
        contactName: saved.legalPerson || saved.contactName || f.legalPerson.trim(),
        status: saved.status || 'pending',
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
