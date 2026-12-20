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
  return (
    d.getFullYear() +
    '-' +
    pad(d.getMonth() + 1) +
    '-' +
    pad(d.getDate()) +
    ' ' +
    pad(d.getHours()) +
    ':' +
    pad(d.getMinutes())
  )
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

const spuStatusMeta = {
  draft: { label: '草稿', tone: 'gray' },
  pending: { label: '待审核', tone: 'amber' },
  approved: { label: '已批准', tone: 'blue' },
  rejected: { label: '已驳回', tone: 'red' },
  on_sale: { label: '在售', tone: 'green' },
  off_sale: { label: '已下架', tone: 'gray' },
  off_shelf: { label: '已下架', tone: 'gray' },
}

const offerStatusMeta = {
  draft: { label: '草稿', tone: 'gray' },
  pending: { label: '待审核', tone: 'amber' },
  pending_review: { label: '待审核', tone: 'amber' },
  active: { label: '生效中', tone: 'green' },
  paused: { label: '已暂停', tone: 'gray' },
  rejected: { label: '已驳回', tone: 'red' },
  expired: { label: '已失效', tone: 'gray' },
}

const orderStatusMeta = {
  pending_payment: { label: '待支付', tone: 'amber', hint: '等待顾客支付，15 分钟未支付自动取消' },
  pending_confirm: { label: '待确认', tone: 'blue', hint: '顾客已支付，请尽快确认或拒绝' },
  pending_ship: { label: '待发货', tone: 'blue', hint: '已确认订单，请填写物流并发货' },
  shipped: { label: '已发货', tone: 'green', hint: '已发货，等待顾客确认收货' },
  completed: { label: '已完成', tone: 'gray', hint: '顾客已确认收货，订单完成' },
  cancelled: { label: '已取消', tone: 'red', hint: '订单已取消' },
}

const paymentMethods = {
  wechat: '微信支付',
  alipay: '支付宝',
  card: '银行卡',
}

function spuMeta(status) {
  return spuStatusMeta[status] || { label: status, tone: 'gray' }
}

function offerMeta(status) {
  return offerStatusMeta[status] || { label: status, tone: 'gray' }
}

function orderMeta(status) {
  return orderStatusMeta[status] || { label: status, tone: 'gray', hint: '' }
}

module.exports = {
  image,
  money,
  dateTime,
  dateOnly,
  relativeDay,
  spuStatusMeta,
  offerStatusMeta,
  orderStatusMeta,
  spuMeta,
  offerMeta,
  orderMeta,
  paymentMethods,
}
