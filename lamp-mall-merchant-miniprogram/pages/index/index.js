const api = require('../../utils/api')
const fmt = require('../../utils/format')

Page({
  data: {
    needLogin: false,
    loading: true,
    merchant: null,
    stats: {},
    revenueText: '0',
    avatar: '店',
    recentOrders: [],
    unread: 0,
    recommendations: [],
    categories: [],
    banners: [],
    keyword: '',
  },

  onShow() {
    if (!api.currentMerchant()) {
      this.setData({ needLogin: true, loading: false, merchant: null })
      return
    }
    this.load()
  },

  load() {
    this.setData({ loading: true })
    api
      .dashboard()
      .then((data) => {
        this.setData({
          merchant: data.merchant,
          stats: data.stats,
          revenueText: fmt.money(data.stats.revenue),
          avatar: (data.merchant.brand || '店').charAt(0),
          recentOrders: data.recentOrders,
          needLogin: false,
          loading: false,
        })
        return Promise.all([api.offers(), api.orders(), api.search({}), api.categories(), api.getSettings()])
      })
      .then(([offers, orders, products, categories, settings]) => {
        const read = wx.getStorageSync('lumina.merchantRead') || []
        const offerUnread = offers.filter((o) => (o.status === 'rejected' || o.status === 'pending_review') && read.indexOf('o-' + o.id) < 0).length
        const orderUnread = orders.filter((o) => (o.status === 'pending_confirm' || o.status === 'pending_ship') && read.indexOf('ord-' + o.id) < 0).length
        const recs = products.slice(0, 4).map((p) => Object.assign({}, p, {
          priceText: p.minPrice === p.maxPrice ? fmt.money(p.minPrice) : `${fmt.money(p.minPrice)} - ${fmt.money(p.maxPrice)}`,
        }))
        const bannerProducts = products.slice(0, 6)
        const configured = (settings && settings.merchantBanners) || []
        const validConfigured = configured.filter((b) => b && b.id && b.image)
        this.setData({
          unread: offerUnread + orderUnread,
          recommendations: recs,
          categories,
          banners: validConfigured.length
            ? validConfigured.map((b) => ({ id: b.id, image: b.image, title: b.link || '精选' }))
            : bannerProducts.map((p) => ({ id: p.id, image: p.image, title: p.title })),
        })
      })
      .catch((e) => {
        this.setData({ loading: false })
        wx.showToast({ title: e.message || '加载失败', icon: 'none' })
      })
  },

  goLogin() {
    wx.navigateTo({ url: '/pages/login/login' })
  },

  goProducts() {
    wx.switchTab({ url: '/pages/products/products' })
  },

  goOrders() {
    wx.switchTab({ url: '/pages/orders/orders' })
  },

  goOffers() {
    wx.navigateTo({ url: '/pages/offers/offers' })
  },

  goQualification() {
    wx.navigateTo({ url: '/pages/qualification/qualification' })
  },

  goOrderDetail(e) {
    wx.navigateTo({ url: '/pages/order-detail/order-detail?id=' + e.currentTarget.dataset.id })
  },

  goProduct(e) {
    wx.navigateTo({ url: '/pages/product-preview/product-preview?id=' + e.currentTarget.dataset.id + '&readOnly=1' })
  },

  onKeyword(e) {
    this.setData({ keyword: e.detail.value })
  },

  onSearch() {
    wx.navigateTo({ url: '/pages/catalog/catalog?kw=' + encodeURIComponent(this.data.keyword || '') })
  },

  goImageSearch() {
    wx.navigateTo({ url: '/pages/image-search/image-search' })
  },

  goCatalog() {
    wx.navigateTo({ url: '/pages/catalog/catalog' })
  },

  goCategory(e) {
    wx.navigateTo({ url: '/pages/catalog/catalog?cat=' + e.currentTarget.dataset.id })
  },

  onBanner(e) {
    const id = e.currentTarget.dataset.id
    if (id) wx.navigateTo({ url: '/pages/product-preview/product-preview?id=' + id + '&readOnly=1' })
  },

  goNotifications() {
    wx.navigateTo({ url: '/pages/notifications/notifications' })
  },
})
