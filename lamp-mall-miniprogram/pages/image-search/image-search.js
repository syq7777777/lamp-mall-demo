const api = require('../../utils/api')
const navTitle = require('../../utils/nav-title')
const { featureFromPixels, compare } = require('../../utils/image-features')
const { localizeTitle } = require('../../utils/content-i18n')

const REMOTE_TIMEOUT_MS = 18000
const config = require('../../config')
const compressForSearch = (src) => new Promise((resolve) => {
  if (!wx.compressImage) return resolve(src)
  wx.compressImage({ src, quality: 55, compressedWidth: 320, success: (res) => resolve(res.tempFilePath || src), fail: () => resolve(src) })
})

Page({
  data: {
    preview: '',
    stage: 'idle',
    hits: [],
    error: '',
    localMatch: false,
    lang: 'zh',
    samples: [
      { label: '锥形吊灯', labelEn: 'Cone pendant', path: '/assets/products/pendant-cone.jpg' },
      { label: '蘑菇台灯', labelEn: 'Mushroom table lamp', path: '/assets/products/table-mushroom.jpg' },
      { label: '弧形落地灯', labelEn: 'Arc floor lamp', path: '/assets/products/floor-arc.jpg' },
    ],
  },

  onLoad() {
    this.setData({ lang: wx.getStorageSync('lumina.lang') || 'zh' })
  },

  chooseImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['compressed'],
      success: (res) => {
        const file = res.tempFiles && res.tempFiles[0]
        if (file) this.start(file.tempFilePath)
      },
    })
  },

  useSample(e) {
    this.start(e.currentTarget.dataset.path)
  },

  async start(path) {
    const request = this.searchRequest = {}
    this.setData({ preview: path, stage: 'searching', hits: [], error: '', localMatch: false })
    let timer
    if (config.CLOUD_ENV) {
      try {
        const hits = await Promise.race([
          this.searchCloud(path, request),
          new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('图搜超时')), REMOTE_TIMEOUT_MS) }),
        ])
        if (this.searchRequest === request) this.showHits(hits, false)
        return
      } catch (error) {
        request.cloudEnded = true
      } finally {
        clearTimeout(timer)
      }
    }
    if (this.searchRequest !== request) return
    try {
      const hits = await this.searchLocal(await this.extract(path))
      if (this.searchRequest === request) this.showHits(hits, true)
    } catch (error) {
      if (this.searchRequest !== request) return
      const message = this.data.lang === 'en' ? 'Image search is unavailable. Try another photo or use text search.' : '图搜暂不可用，请换一张图片或使用文字搜索'
      this.setData({ stage: 'idle', error: message })
    }
  },

  async searchCloud(path, request) {
    const smallPath = await compressForSearch(path)
    const imageBase64 = await new Promise((resolve, reject) => {
      wx.getFileSystemManager().readFile({
        filePath: smallPath,
        encoding: 'base64',
        success: (res) => resolve(res.data || ''),
        fail: (err) => reject(err),
      })
    })
    if (this.searchRequest !== request || request.cloudEnded) return []
    const job = await api.submitImageSearch(imageBase64)
    const id = job && job.id
    if (!id) throw new Error('图搜任务提交失败')
    while (this.searchRequest === request && !request.cloudEnded) {
      await new Promise((resolve) => setTimeout(resolve, 700))
      if (this.searchRequest !== request || request.cloudEnded) return []
      const result = await api.getImageSearchResult(id)
      if (!result) continue
      if (result.status === 'error') throw new Error(result.message || '搜图失败')
      if (result.status !== 'done') continue
      return result.hit === false ? [] : this.buildCloudHits(result.results || [])
    }
    return []
  },

  async buildCloudHits(results) {
    const candidates = results.map((item, index) => {
      const match = /^SPU(\d+)_/i.exec(String(item.assetId || ''))
      const mappedId = item.spuId && String(item.spuId).indexOf('spu-') === 0
        ? String(item.spuId)
        : (match ? 'spu-f' + String(Number(match[1])).padStart(2, '0') : '')
      return {
        key: item.assetId || ('image-' + index),
        spuId: mappedId,
        score: item.score,
        scoreText: Number.isFinite(item.score) && item.score >= 0 && item.score <= 1 ? Math.round(item.score * 100) + '%' : '',
        image: item.mallImage || (item.mainImage && /^https:\/\//.test(item.mainImage) ? item.mainImage : ''),
        title: item.title,
      }
    }).filter((item) => item.spuId)
    const hits = []
    for (const item of candidates) {
      if (hits.length >= 8) break
      if (hits.some((hit) => hit.spuId === item.spuId)) continue
      let product = null
      let detail = null
      try {
        detail = await api.getProduct(item.spuId)
        product = detail && detail.spu ? detail.spu : detail
      } catch (e) {
        product = null
      }
      const skus = (detail && detail.skus) || []
      if (!product || (product.status && product.status !== 'on_sale') || !skus.some((sku) => (sku.offers || []).length)) continue
      hits.push({
        key: item.key,
        spuId: item.spuId,
        title: product.title || item.title,
        image: (product.images && product.images[0]) || item.image,
        score: item.score,
        scoreText: item.scoreText,
        reason: this.data.lang === 'en' ? 'AI visual similarity' : 'AI 视觉相似度',
        external: false,
        skuCount: ((detail && detail.skus) || product.skus || []).length,
      })
    }
    return hits
  },

  extract(path) {
    return new Promise((resolve, reject) => {
      wx.createSelectorQuery()
        .select('#featureCanvas')
        .fields({ node: true, size: true })
        .exec((res) => {
          if (!res || !res[0] || !res[0].node) {
            reject(new Error(this.data.lang === 'en' ? 'Local image analysis is not supported here.' : '当前环境不支持本地图片分析'))
            return
          }
          const canvas = res[0].node
          canvas.width = 48
          canvas.height = 48
          const ctx = canvas.getContext('2d')
          const img = canvas.createImage()
          img.onload = () => {
            try {
              ctx.drawImage(img, 0, 0, 48, 48)
              const data = ctx.getImageData(0, 0, 48, 48).data
              resolve(featureFromPixels(data))
            } catch (e) {
              reject(new Error(this.data.lang === 'en' ? 'Could not read the image. Try another one.' : '图片读取失败，请换一张'))
            }
          }
          img.onerror = () => reject(new Error(this.data.lang === 'en' ? 'Could not decode the image. Try another one.' : '图片解码失败，请换一张'))
          img.src = path
        })
    })
  },

  onShow() {
    navTitle.apply(wx.getStorageSync('lumina.lang') || 'zh')
    const lang = wx.getStorageSync('lumina.lang') || 'zh'
    if (lang === this.data.lang) return
    this.setData({ lang })
  },

  async searchLocal(query) {
    const candidates = await api.getImageCandidates()
    return (candidates || [])
      .map((candidate) => Object.assign({}, candidate, compare(query, candidate.feature)))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((hit) => Object.assign({}, hit, {
        key: hit.spuId,
        title: localizeTitle(hit.title, this.data.lang),
        reason: this.data.lang === 'en' ? 'Ranked by color and outline' : '按颜色与轮廓排序',
      }))
  },

  showHits(hits, localMatch) {
    const error = hits.length ? '' : this.data.lang === 'en' ? 'No similar on-sale lamps found. Try another photo.' : '没有找到相似的在售灯具，请换一张图片试试'
    this.setData({ hits, stage: hits.length ? 'done' : 'empty', error, localMatch })
  },

  reset() {
    this.searchRequest = null
    this.setData({ preview: '', stage: 'idle', hits: [], error: '', localMatch: false })
  },

  onUnload() {
    this.searchRequest = null
  },

  goSearch() {
    wx.navigateTo({ url: '/pages/search/search' })
  },

  goProduct(e) {
    const id = e.currentTarget.dataset.id
    if (!id) {
      wx.showToast({ title: this.data.lang === 'en' ? 'Reference image, not a mall product' : '这是参考图库图片，未关联商城商品', icon: 'none' })
      return
    }
    wx.navigateTo({ url: '/pages/product/product?id=' + id })
  },
})
