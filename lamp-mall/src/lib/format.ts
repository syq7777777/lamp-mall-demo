import type { MerchantStatus, OfferStatus, OrderStatus, SpuStatus } from '../types'

export const money = (value: number) =>
  value.toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })

export const yuan = (value: number) => `¥${money(value)}`

export const pct = (value: number) => `${Math.round(value * 100)}%`

export const dateTime = (isoString: string) => {
  const d = new Date(isoString)
  if (Number.isNaN(d.getTime())) return isoString
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(
    d.getMinutes(),
  )}`
}

export const dateOnly = (isoString: string) => dateTime(isoString).slice(0, 10)

export const relativeDay = (isoString: string) => {
  const diff = Date.now() - new Date(isoString).getTime()
  const days = Math.floor(diff / 86400000)
  if (days <= 0) return '今天'
  if (days === 1) return '昨天'
  if (days < 30) return `${days} 天前`
  return dateOnly(isoString)
}

type Tone = 'gray' | 'amber' | 'green' | 'red' | 'blue' | 'dark'

export const orderStatusMeta: Record<OrderStatus, { label: string; tone: Tone; hint: string }> = {
  pending_payment: {
    label: '待支付',
    tone: 'amber',
    hint: '订单已创建，请在 15 分钟内完成支付，超时自动取消',
  },
  pending_confirm: { label: '待确认', tone: 'blue', hint: '支付成功，等待商家确认订单' },
  pending_ship: { label: '待发货', tone: 'blue', hint: '商家已确认，正在备货' },
  shipped: { label: '已发货', tone: 'green', hint: '商家已提交发货凭证' },
  completed: { label: '已完成', tone: 'gray', hint: '已确认收货，可评价商品' },
  cancelled: { label: '已取消', tone: 'red', hint: '订单已取消，库存已释放' },
}

export const spuStatusMeta: Record<SpuStatus, { label: string; tone: Tone }> = {
  draft: { label: '草稿', tone: 'gray' },
  pending: { label: '待审核', tone: 'amber' },
  approved: { label: '已批准', tone: 'blue' },
  rejected: { label: '已驳回', tone: 'red' },
  on_sale: { label: '已上架', tone: 'green' },
  off_sale: { label: '已下架', tone: 'gray' },
}

export const offerStatusMeta: Record<OfferStatus, { label: string; tone: Tone }> = {
  draft: { label: '草稿', tone: 'gray' },
  pending: { label: '待审核', tone: 'amber' },
  active: { label: '生效中', tone: 'green' },
  expired: { label: '已过期', tone: 'gray' },
  rejected: { label: '已驳回', tone: 'red' },
}

export const merchantStatusMeta: Record<MerchantStatus, { label: string; tone: Tone }> = {
  pending: { label: '审核中', tone: 'amber' },
  approved: { label: '已通过', tone: 'green' },
  rejected: { label: '已驳回', tone: 'red' },
}

export const stars = (rating: number) => '★★★★★'.slice(0, Math.max(0, Math.min(5, Math.round(rating))))
