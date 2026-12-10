const api = require('../../utils/api')

const FRIEND_SEARCH_URL = 'https://defines-diagram-poll-richards.trycloudflare.com/api/friend-search'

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
    let imageBase64 = ''
    try {
      imageBase64 = await new Promise((resolve, reject) => {
        wx.getFileSystemManager().readFile({
          filePath: path,
          encoding: 'base64',
          success: (res) => resolve(res.data || ''),
          fail: reject,
        })
      })
    } catch (e) {
      this.setData({ stage: 'idle', error: '图片读取失败' })
      return
    }
    wx.request({
      url: FRIEND_SEARCH_URL,
      method: 'POST',
      header: { 'content-type': 'application/json' },
      data: { imageBase64 },
      success: (res) => {
        try {
          const payload = res.data || {}
          if (payload.code !== 200 || !payload.data) throw new Error(payload.message || '搜图服务返回异常')
          const products = this.data.products || []
          const byId = {}
          products.forEach((p) => { byId[p.id] = p })
          const hits = []
          ;(payload.data.results || []).forEach((item, index) => {
            const match = /^SPU(\d+)_/i.exec(String(item.assetId || ''))
            const mappedId = match ? 'spu-f' + String(Number(match[1])).padStart(2, '0') : ''
            let product = mappedId ? byId[mappedId] : null
            if (!product) {
              const title = String(item.title || '')
              product = products.find((p) => p.title && (title.indexOf(p.title) >= 0 || p.title.indexOf(title) >= 0))
            }
            if (!product) return
            if (hits.some((h) => h.spuId === product.id)) return
            hits.push({
              key: item.assetId || ('hit-' + index),
              spuId: product.id,
              title: product.title,
              image: product.image,
              scoreText: Math.round(Number(item.score || 0) * 100) + '%',
              status: product.status,
              minPriceText: product.minPriceText,
            })
          })
          this.setData({ hits, stage: 'done' })
        } catch (e) {
          this.setData({ stage: 'idle', error: e.message || '搜图失败' })
        }
      },
      fail: (err) => {
        this.setData({ stage: 'idle', error: (err && err.errMsg) || '搜图服务不可用' })
      },
    })
  },

  goProduct(e) {
    wx.navigateTo({ url: '/pages/product/product?id=' + e.currentTarget.dataset.id })
  },
})
