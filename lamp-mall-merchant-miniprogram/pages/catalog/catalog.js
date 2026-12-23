const api = require('../../utils/api')
const fmt = require('../../utils/format')

Page({
  data: {
    keyword: '',
    categoryId: '',
    categories: [],
    list: [],
    loading: true,
  },

  onLoad(options) {
    this.setData({
      keyword: decodeURIComponent(options.kw || ''),
      categoryId: options.cat || '',
    })
    this.load()
  },

  async load() {
    this.setData({ loading: true })
    try {
      const [categories, list] = await Promise.all([
        api.categories(),
        api.search({ keyword: this.data.keyword, categoryId: this.data.categoryId }),
      ])
      this.setData({
        categories,
        list: list.map((p) => Object.assign({}, p, {
          priceText: p.minPrice === p.maxPrice ? fmt.money(p.minPrice) : `${fmt.money(p.minPrice)} - ${fmt.money(p.maxPrice)}`,
        })),
        loading: false,
      })
    } catch (e) {
      this.setData({ loading: false })
      wx.showToast({ title: e.message || '加载失败', icon: 'none' })
    }
  },

  onKeyword(e) {
    this.setData({ keyword: e.detail.value })
  },

  onSearch() {
    this.load()
  },

  pickCategory(e) {
    const id = e.currentTarget.dataset.id
    this.setData({ categoryId: this.data.categoryId === id ? '' : id }, () => this.load())
  },

  goProduct(e) {
    wx.navigateTo({ url: '/pages/product-preview/product-preview?id=' + e.currentTarget.dataset.id + '&readOnly=1' })
  },
})
