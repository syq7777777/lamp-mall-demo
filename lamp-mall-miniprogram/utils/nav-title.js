const TITLES = {
  'pages/index/index': ['LUMINA 灯具商城', 'LUMINA Lighting Mall'],
  'pages/search/search': ['搜索灯具', 'Search lamps'],
  'pages/image-search/image-search': ['以图搜图', 'Image search'],
  'pages/product/product': ['灯具详情', 'Lamp details'],
  'pages/orders/orders': ['我的订单', 'My orders'],
  'pages/order-detail/order-detail': ['订单详情', 'Order details'],
  'pages/me/me': ['我的', 'Me'],
  'pages/login/login': ['顾客登录', 'Customer sign in'],
  'pages/agreement/agreement': ['协议', 'Agreement'],
  'pages/contact/contact': ['联系客服', 'Contact service'],
}

function apply(lang, override) {
  try {
    const pages = getCurrentPages()
    const current = pages && pages[pages.length - 1]
    const pair = current && TITLES[current.route]
    const title = override || (pair ? pair[lang === 'en' ? 1 : 0] : '')
    if (title) wx.setNavigationBarTitle({ title })
  } catch (e) {
    /* 导航标题失败不影响页面 */
  }
}

module.exports = { apply }
