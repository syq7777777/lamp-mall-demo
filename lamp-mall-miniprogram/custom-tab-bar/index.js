Component({
  data: {
    selected: 0,
    list: [],
  },

  lifetimes: {
    attached() {
      this.refresh()
    },
  },

  pageLifetimes: {
    show() {
      this.refresh()
    },
  },

  methods: {
    refresh() {
      const lang = wx.getStorageSync('lumina.lang') || 'zh'
      const list = [
        { path: '/pages/index/index', text: lang === 'en' ? 'Home' : '首页', icon: '/assets/tab/home.png', active: '/assets/tab/home-active.png' },
        { path: '/pages/image-search/image-search', text: lang === 'en' ? 'Search' : '图搜', icon: '/assets/tab/camera.png', active: '/assets/tab/camera-active.png' },
        { path: '/pages/orders/orders', text: lang === 'en' ? 'Orders' : '订单', icon: '/assets/tab/receipt.png', active: '/assets/tab/receipt-active.png' },
        { path: '/pages/me/me', text: lang === 'en' ? 'Me' : '我的', icon: '/assets/tab/user.png', active: '/assets/tab/user-active.png' },
      ]
      const pages = getCurrentPages()
      const route = pages.length ? pages[pages.length - 1].route : ''
      const selected = Math.max(0, list.findIndex((item) => item.path === '/' + route))
      this.setData({ list, selected })
    },

    switchTab(e) {
      const path = e.currentTarget.dataset.path
      wx.switchTab({ url: path })
    },
  },
})
