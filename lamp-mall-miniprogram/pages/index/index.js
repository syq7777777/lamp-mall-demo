const api = require('../../utils/api')

const spaces = [
  { name: '客厅', labelEn: 'Living room', desc: '会客与氛围主光', descEn: 'Main light for hosting and ambience', img: '/assets/products/pendant-ring.jpg' },
  { name: '卧室', labelEn: 'Bedroom', desc: '柔光与阅读辅助', descEn: 'Soft light and reading support', img: '/assets/products/ceiling-flush.jpg' },
  { name: '餐厅', labelEn: 'Dining room', desc: '餐桌上方的暖光', descEn: 'Warm light above the dining table', img: '/assets/products/pendant-linear.jpg' },
  { name: '书房', labelEn: 'Study', desc: '专注与高显色', descEn: 'Focused high-CRI light', img: '/assets/products/table-mushroom.jpg' },
]

Page({
  data: {
    user: null,
    keyword: '',
    categories: [],
    products: [],
    banners: [],
    shown: [],
    spaces,
    tab: 'recommend',
    stats: { products: 0, categories: 0, brands: 0 },
    loading: true,
    lang: 'zh',
  },

  onLoad() {
    this.setData({ lang: wx.getStorageSync('lumina.lang') || 'zh' })
    this.load()
  },

  onShow() {
    const lang = wx.getStorageSync('lumina.lang') || 'zh'
    const changed = lang !== this.data.lang
    this.setData({ user: api.currentUser(), lang })
    if (changed) this.load()
  },

  onPullDownRefresh() {
    this.load().then(() => wx.stopPullDownRefresh())
  },

  async load() {
    try {
      const [rawCategories, products, settings] = await Promise.all([api.getCategories(), api.search({}), api.getSettings()])
      const categories = (rawCategories || []).map((c) => Object.assign({}, c, {
        name: this.data.lang === 'en' ? (c.en || c.name) : c.name,
      }))
      const brands = []
      (products || []).forEach((p) => {
        if (brands.indexOf(p.brand) < 0) brands.push(p.brand)
      })
      const configured = (settings && settings.customerBanners) || []
      const banners = configured.filter((b) => b.image).length
        ? configured.filter((b) => b.image).map((b) => ({ id: b.id, image: b.image, title: b.link || '活动' }))
        : (products || []).slice(0, 3).map((p) => ({ id: p.id, image: p.image, title: p.title }))
      this.setData({
        categories,
        products: products || [],
        banners,
        shown: products || [],
        stats: { products: (products || []).length, categories: categories.length, brands: brands.length },
        loading: false,
      })
      this.applyTab()
    } catch (e) {
      this.setData({ loading: false })
      wx.showToast({ title: this.data.lang === 'en' ? 'Failed to load' : (e.message || '加载失败'), icon: 'none' })
    }
  },

  applyTab() {
    const { tab, products } = this.data
    let shown = products
    if (tab === 'sales') shown = products.slice().sort((a, b) => b.sales - a.sales)
    if (tab === 'multi') shown = products.filter((p) => p.merchantCount > 1)
    this.setData({ shown })
  },

  onTab(e) {
    this.setData({ tab: e.currentTarget.dataset.key }, () => this.applyTab())
  },

  onKeyword(e) {
    this.setData({ keyword: e.detail.value })
  },

  onSearch() {
    const kw = (this.data.keyword || '').trim()
    wx.navigateTo({ url: '/pages/search/search' + (kw ? '?kw=' + encodeURIComponent(kw) : '') })
  },

  goImage() {
    wx.switchTab({ url: '/pages/image-search/image-search' })
  },

  goSearchAll() {
    wx.navigateTo({ url: '/pages/search/search' })
  },

  goCategory(e) {
    wx.navigateTo({ url: '/pages/search/search?cat=' + e.currentTarget.dataset.id })
  },

  goProduct(e) {
    wx.navigateTo({ url: '/pages/product/product?id=' + e.currentTarget.dataset.id })
  },

  goSpace(e) {
    wx.navigateTo({ url: '/pages/search/search?space=' + encodeURIComponent(e.currentTarget.dataset.name) })
  },

  goMe() {
    wx.switchTab({ url: '/pages/me/me' })
  },

  goContact() {
    wx.navigateTo({ url: '/pages/contact/contact' })
  },

  onLang() {
    const lang = this.data.lang === 'en' ? 'zh' : 'en'
    wx.setStorageSync('lumina.lang', lang)
    this.setData({ lang }, () => {
      if (this.getTabBar && this.getTabBar()) this.getTabBar().refresh()
      this.load()
    })
  },
})
