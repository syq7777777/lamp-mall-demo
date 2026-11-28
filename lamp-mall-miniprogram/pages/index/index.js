const api = require('../../utils/api')
const { localizeTitle } = require('../../utils/content-i18n')
const navTitle = require('../../utils/nav-title')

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
    navTitle.apply(wx.getStorageSync('lumina.lang') || 'zh')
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
      const categoryList = Array.isArray(rawCategories) ? rawCategories : []
      const productList = Array.isArray(products) ? products : []
      const categories = []
      for (let i = 0; i < categoryList.length; i += 1) {
        const c = categoryList[i]
        categories.push(Object.assign({}, c, {
          name: this.data.lang === 'en' ? (c.en || c.name) : c.name,
        }))
      }
      const brands = []
      for (let i = 0; i < productList.length; i += 1) {
        if (brands.indexOf(productList[i].brand) < 0) brands.push(productList[i].brand)
      }
      const configured = (settings && Array.isArray(settings.customerBanners)) ? settings.customerBanners : []
      const banners = []
      let hasConfiguredBanner = false
      for (let i = 0; i < configured.length; i += 1) {
        if (configured[i].image) {
          hasConfiguredBanner = true
          const rawTitle = configured[i].link || ''
          const isUrl = /^https?:\/\//i.test(rawTitle)
          const fallbackTitle = this.data.lang === 'en' ? 'Featured' : '精选'
          banners.push({ id: configured[i].id, image: configured[i].image, title: isUrl ? fallbackTitle : (localizeTitle(rawTitle, this.data.lang) || fallbackTitle) })
        }
      }
      if (!hasConfiguredBanner) {
        for (let i = 0; i < productList.length && i < 3; i += 1) {
          banners.push({ id: productList[i].id, image: productList[i].image, title: localizeTitle(productList[i].title, this.data.lang) || productList[i].title })
        }
      }
      this.setData({
        categories,
        products: productList,
        banners,
        shown: productList,
        stats: { products: productList.length, categories: categories.length, brands: brands.length },
        loading: false,
      })
      this.applyTab()
    } catch (e) {
      console.error('[home load]', e)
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
      navTitle.apply(lang)
      if (this.getTabBar && this.getTabBar()) this.getTabBar().refresh()
      this.load()
    })
  },
})
