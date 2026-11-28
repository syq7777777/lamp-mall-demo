const { localizeTitle } = require('../../utils/content-i18n')

Component({
  properties: {
    product: { type: Object, value: {} },
    lang: { type: String, value: 'zh' },
  },
  data: { spaceText: '', styleText: '', titleText: '' },
  observers: {
    'product, lang': function (product, lang) {
      const spaceMap = { 客厅: 'Living room', 卧室: 'Bedroom', 餐厅: 'Dining room', 书房: 'Study', 玄关: 'Entryway', 户外: 'Outdoor' }
      const styleMap = { 现代简约: 'Modern minimal', 轻奢: 'Light luxury', 北欧: 'Nordic', 日式: 'Japanese', 工业风: 'Industrial' }
      this.setData({
        titleText: localizeTitle(product.title, lang),
        spaceText: lang === 'en' ? (spaceMap[product.space] || product.space) : product.space,
        styleText: lang === 'en' ? (styleMap[product.style] || product.style) : product.style,
      })
    },
  },
  methods: {
    onTap() {
      const id = this.data.product && this.data.product.id
      if (id) wx.navigateTo({ url: '/pages/product/product?id=' + id })
    },
  },
})
