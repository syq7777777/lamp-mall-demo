const api = require('../../utils/api')
const navTitle = require('../../utils/nav-title')
const { mapSearchKeyword } = require('../../utils/content-i18n')

const sorts = [
  { key: 'recommend', label: '综合' },
  { key: 'sales', label: '销量' },
  { key: 'priceAsc', label: '价升' },
  { key: 'priceDesc', label: '价降' },
]
const sortsEn = [
  { key: 'recommend', label: 'Recommended' },
  { key: 'sales', label: 'Sales' },
  { key: 'priceAsc', label: 'Price ↑' },
  { key: 'priceDesc', label: 'Price ↓' },
]
const colorTemps = ['2700K', '3000K', '4000K']
const spaces = [
  { value: '客厅', label: '客厅', labelEn: 'Living room' },
  { value: '卧室', label: '卧室', labelEn: 'Bedroom' },
  { value: '餐厅', label: '餐厅', labelEn: 'Dining room' },
  { value: '其他', label: '其他', labelEn: 'Other' },
  { value: '书房', label: '书房', labelEn: 'Study' },
  { value: '玄关', label: '玄关', labelEn: 'Entryway' },
  { value: '户外', label: '户外', labelEn: 'Outdoor' },
]

Page({
  data: {
    keyword: '',
    sort: 'recommend',
    categoryId: '',
    space: '',
    colorTemp: '',
    categories: [],
    products: [],
    loading: true,
    showFilter: false,
    sorts,
    colorTemps,
    spaces,
    lang: 'zh',
  },

  onLoad(options) {
    const lang = wx.getStorageSync('lumina.lang') || 'zh'
    this.setData({
      keyword: options.kw ? decodeURIComponent(options.kw) : '',
      categoryId: options.cat || '',
      space: options.space ? decodeURIComponent(options.space) : '',
      lang,
      sorts: lang === 'en' ? sortsEn : sorts,
    })
    this.refreshFilters(lang)
    this.search()
  },

  async refreshFilters(lang) {
    try {
      const [raw, all] = await Promise.all([api.getCategories(), api.search({})])
      const products = all || []
      const categoryIds = new Set(products.map((p) => p.categoryId))
      const availableSpaces = new Set(products.map((p) => p.space))
      const availableTemps = new Set()
      products.forEach((p) => (p.colorTemps || []).forEach((t) => availableTemps.add(t)))
      const patch = {
        categories: (raw || []).filter((c) => categoryIds.has(c.id)).map((c) => Object.assign({}, c, {
          name: lang === 'en' ? (c.en || c.name) : c.name,
        })),
        spaces: spaces.filter((s) => availableSpaces.has(s.value)),
        colorTemps: colorTemps.filter((t) => availableTemps.has(t)),
      }
      if (this.data.categoryId && !categoryIds.has(this.data.categoryId)) patch.categoryId = ''
      if (this.data.space && !availableSpaces.has(this.data.space)) patch.space = ''
      if (this.data.colorTemp && !availableTemps.has(this.data.colorTemp)) patch.colorTemp = ''
      this.setData(patch)
    } catch (e) {
      // keep the existing filter options if the catalog refresh fails
    }
  },

  onShow() {
    navTitle.apply(wx.getStorageSync('lumina.lang') || 'zh')
    const lang = wx.getStorageSync('lumina.lang') || 'zh'
    if (lang === this.data.lang) return
    this.setData({ lang, sorts: lang === 'en' ? sortsEn : sorts }, () => {
      this.refreshFilters(lang)
      this.search()
    })
  },

  async search() {
    this.setData({ loading: true })
    try {
      const products = await api.search({
        keyword: mapSearchKeyword(this.data.keyword, this.data.lang),
        categoryId: this.data.categoryId,
        space: this.data.space,
        colorTemp: this.data.colorTemp,
        sort: this.data.sort,
      })
      this.setData({ products: products || [], loading: false })
    } catch (e) {
      this.setData({ loading: false })
      wx.showToast({ title: this.data.lang === 'en' ? 'Search failed' : (e.message || '搜索失败'), icon: 'none' })
    }
  },

  onInput(e) {
    this.setData({ keyword: e.detail.value })
  },

  onConfirm() {
    this.search()
  },

  onSort(e) {
    this.setData({ sort: e.currentTarget.dataset.key }, () => this.search())
  },

  toggleFilter() {
    this.setData({ showFilter: !this.data.showFilter })
  },

  pickCategory(e) {
    const id = e.currentTarget.dataset.id
    this.setData({ categoryId: this.data.categoryId === id ? '' : id })
  },

  pickSpace(e) {
    const name = e.currentTarget.dataset.name
    this.setData({ space: this.data.space === name ? '' : name })
  },

  pickColor(e) {
    const value = e.currentTarget.dataset.value
    this.setData({ colorTemp: this.data.colorTemp === value ? '' : value })
  },

  applyFilter() {
    this.setData({ showFilter: false })
    this.search()
  },

  reset() {
    this.setData({ categoryId: '', space: '', colorTemp: '', keyword: '', sort: 'recommend' }, () => this.search())
  },

  goImage() {
    wx.switchTab({ url: '/pages/image-search/image-search' })
  },
})
