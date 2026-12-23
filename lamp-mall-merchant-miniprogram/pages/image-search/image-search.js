const api = require('../../utils/api')

const REMOTE_TIMEOUT_MS = 18000
const compressForSearch = (src) => new Promise((resolve) => {
  if (!wx.compressImage) return resolve(src)
  wx.compressImage({ src, quality: 55, compressedWidth: 320, success: (res) => resolve(res.tempFilePath || src), fail: () => resolve(src) })
})

Page({
  data: {
    preview: '',
    stage: 'idle',
    hits: [],
    products: [],
    error: '',
  },

  onShow() {
    if (!api.currentMerchant()) {
      wx.redirectTo({ url: '/pages/login/login' })
      return
    }
    this.loadProducts()
  },

  async loadProducts() {
    try {
      const products = await api.products()
      this.setData({ products: Array.isArray(products) ? products : [] })
    } catch (e) {
      this.setData({ error: e.message || '商品加载失败' })
    }
  },

  chooseImage() {
    const choose = wx.chooseMedia
      ? (opts) => wx.chooseMedia({ count: 1, mediaType: ['image'], sourceType: ['album', 'camera'], ...opts })
      : (opts) => wx.chooseImage({ count: 1, sourceType: ['album', 'camera'], ...opts })
    choose({
      success: (res) => {
        const file = wx.chooseMedia ? res.tempFiles && res.tempFiles[0] : null
        const path = wx.chooseMedia ? (file && file.tempFilePath) : (res.tempFilePaths && res.tempFilePaths[0])
        if (!path) return
        this.setData({ preview: path, hits: [], error: '', stage: 'searching' })
        this.search(path)
      },
    })
  },

  async search(path) {
    const request = this.searchRequest = {}
    let timer
    try {
      const hits = await Promise.race([
        this.searchCloud(path, request),
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('图搜超时，请重试')), REMOTE_TIMEOUT_MS) }),
      ])
      if (this.searchRequest === request) this.applyResults(hits)
    } catch (error) {
      if (this.searchRequest === request) {
        const message = error?.message || ''
        const hint = error?.code !== 'CLOUD_FAIL' && /[\u4e00-\u9fff]/.test(message)
          ? message
          : '图搜服务暂不可用，请稍后重试或使用商品库'
        this.setData({ stage: 'idle', error: hint })
      }
    } finally {
      request.ended = true
      clearTimeout(timer)
    }
  },

  async searchCloud(path, request) {
    const smallPath = await compressForSearch(path)
    const imageBase64 = await new Promise((resolve, reject) => {
      wx.getFileSystemManager().readFile({
        filePath: smallPath,
        encoding: 'base64',
        success: (res) => resolve(res.data || ''),
        fail: () => reject(new Error('图片读取失败')),
      })
    })
    if (this.searchRequest !== request || request.ended) return []
    const job = await api.submitImageSearch(imageBase64)
    const id = job && job.id
    if (!id) throw new Error('图搜任务提交失败')
    while (this.searchRequest === request && !request.ended) {
      await new Promise((resolve) => setTimeout(resolve, 700))
      if (this.searchRequest !== request || request.ended) return []
      const result = await api.getImageSearchResult(id)
      if (!result || result.status === 'pending' || result.status === 'processing') continue
      if (result.status === 'error') throw new Error(result.message || '搜图失败')
      if (result.status === 'done') return result.hit === false ? [] : result.results || []
    }
    return []
  },

  onUnload() {
    this.searchRequest = null
  },

  applyResults(results) {
    const products = this.data.products || []
    const byId = {}
    products.forEach((p) => { byId[p.id] = p })
    const hits = []
    results.forEach((item, index) => {
      const match = /^SPU(\d+)_/i.exec(String(item.assetId || ''))
      const mappedId = item.spuId && String(item.spuId).indexOf('spu-') === 0
        ? String(item.spuId)
        : (match ? 'spu-f' + String(Number(match[1])).padStart(2, '0') : '')
      const product = mappedId ? byId[mappedId] : null
      if (!product) return
      if (hits.some((h) => h.spuId === product.id)) return
      hits.push({
        key: item.assetId || ('hit-' + index),
        spuId: product.id,
        title: product.title,
        image: product.image,
        scoreText: Number.isFinite(item.score) && item.score >= 0 && item.score <= 1 ? Math.round(item.score * 100) + '%' : '',
        status: product.status,
        minPriceText: product.minPriceText,
      })
    })
    if (!hits.length) {
      this.setData({ hits: [], stage: 'done', error: '' })
      return
    }
    this.setData({ hits, stage: 'done', error: '' })
  },

  goProduct(e) {
    wx.navigateTo({ url: '/pages/product-preview/product-preview?id=' + e.currentTarget.dataset.id + '&readOnly=1' })
  },
})
