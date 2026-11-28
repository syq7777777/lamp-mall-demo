function image(src) {
  if (!src) return ''
  if (src.indexOf('/img/') === 0) {
    return '/assets/products/' + src.slice(5).replace(/\.svg$/, '.jpg')
  }
  return src
}

function money(value) {
  const num = Number(value) || 0
  const rounded = Math.round(num * 100) / 100
  const text = rounded % 1 === 0 ? String(rounded) : rounded.toFixed(2)
  return text.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

function pad(n) {
  return n < 10 ? '0' + n : String(n)
}

function dateTime(input) {
  if (!input) return '—'
  const d = new Date(input)
  if (isNaN(d.getTime())) return input
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
}

function dateOnly(input) {
  return dateTime(input).slice(0, 10)
}

function relativeDay(input) {
  if (!input) return '—'
  const diff = Date.now() - new Date(input).getTime()
  const days = Math.floor(diff / 86400000)
  if (days <= 0) return '今天'
  if (days === 1) return '昨天'
  if (days < 30) return days + ' 天前'
  return dateOnly(input)
}

const orderStatusMeta = {
  pending_payment: { label: '待支付', tone: 'amber', hint: '请在 15 分钟内完成支付，超时自动取消' },
  pending_confirm: { label: '待确认', tone: 'blue', hint: '支付成功，等待商家确认订单' },
  pending_ship: { label: '待发货', tone: 'blue', hint: '商家已确认，正在备货' },
  shipped: { label: '已发货', tone: 'green', hint: '商家已提交发货凭证' },
  completed: { label: '已完成', tone: 'gray', hint: '已确认收货，可评价商品' },
  cancelled: { label: '已取消', tone: 'red', hint: '订单已取消，库存已释放' },
}

const paymentMethods = {
  wechat: '微信支付',
  alipay: '支付宝',
  card: '银行卡',
}

function orderMeta(status) {
  return orderStatusMeta[status] || { label: status, tone: 'gray', hint: '' }
}

function badgeClass(tone) {
  return 'badge badge-' + tone
}

module.exports = {
  image,
  money,
  dateTime,
  dateOnly,
  relativeDay,
  orderStatusMeta,
  orderMeta,
  paymentMethods,
  badgeClass,
}
