import { readDB, readSession, resetDB, writeDB, writeSession, uid } from './db'
import { closeOrderSession, openOrderSession, readCloudOffers, readCloudOrders, submitCloudOrder } from './cloudSync'
import type { DB, SessionScope } from './db'
import { demoPasswords } from '../data/seed'
import { allProductCards, avgRating, isOfferSellable, productCardView, sellableSkus } from '../lib/catalog'
import type {
  Address,
  AuditLog,
  Category,
  ImageSearchHit,
  Merchant,
  Offer,
  Order,
  PaymentMethod,
  Review,
  SkuSellableView,
  Spu,
  User,
} from '../types'
import type { ProductCardView as Card } from '../lib/catalog'

/**
 * 唯一的数据访问入口。
 * 目前 USE_REMOTE = false：全部调用本地 mock 数据（localStorage 持久化）。
 * 接真实后端时：把 USE_REMOTE 改为 true 或逐条替换 mock 实现，
 * 页面只依赖本文件的返回结构，无需改动。
 */
export const USE_REMOTE = false
export const REMOTE_BASE = '/api'

export class ApiError extends Error {
  code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = code
    this.name = 'ApiError'
  }
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const latency = () => sleep(160 + Math.random() * 180)
const nowIso = () => new Date().toISOString()

/** 预留给真实后端的调用入口（保持错误码形状一致） */
export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${REMOTE_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  })
  if (!res.ok) {
    let code = `HTTP_${res.status}`
    let message = '请求失败，请稍后重试'
    try {
      const body = (await res.json()) as { code?: string; message?: string }
      code = body.code ?? code
      message = body.message ?? message
    } catch {
      /* 非 JSON 错误体 */
    }
    throw new ApiError(code, message)
  }
  return (await res.json()) as T
}

/* ------------------------------------------------------------------ 会话 */

/**
 * 三端各自独立的登录态：顾客 / 商家 / 平台管理各读写自己的会话，
 * 因此可以同一浏览器同时登录三个角色，互不顶号。
 * 入口在启动时通过 configureSessionScope 声明自己属于哪一端。
 */
let sessionScope: SessionScope = 'customer'

export function configureSessionScope(scope: SessionScope) {
  sessionScope = scope
}

const requireUser = (): User => {
  const id = readSession(sessionScope)
  const user = id ? readDB().users.find((u) => u.id === id) : undefined
  if (!user || user.role !== sessionScope)
    throw new ApiError('AUTH_REQUIRED', '请先登录后再继续操作')
  if (user.status === 'disabled') throw new ApiError('PERMISSION_DENIED', '账号已被平台禁用，请联系管理员')
  return user
}

const requireCustomer = (): User => {
  const user = requireUser()
  if (user.role !== 'customer') throw new ApiError('PERMISSION_DENIED', '当前账号不是顾客账号')
  return user
}

const requireMerchant = (): { user: User; merchant: Merchant } => {
  const user = requireUser()
  if (user.role !== 'merchant' || !user.merchantId)
    throw new ApiError('PERMISSION_DENIED', '当前账号不是商家账号')
  const merchant = readDB().merchants.find((m) => m.id === user.merchantId)
  if (!merchant) throw new ApiError('NOT_FOUND', '商家档案不存在')
  return { user, merchant }
}

const requireAdmin = (): User => {
  const user = requireUser()
  if (user.role !== 'admin') throw new ApiError('PERMISSION_DENIED', '当前账号不是平台管理员')
  return user
}

export async function login(phone: string, password: string): Promise<User> {
  await latency()
  const db = readDB()
  const user = db.users.find((u) => u.phone === phone)
  if (!user) throw new ApiError('INVALID_CREDENTIALS', '手机号或密码不正确')
  if ((user.password || demoPasswords[phone]) !== password) throw new ApiError('INVALID_CREDENTIALS', '手机号或密码不正确')
  if (user.status === 'disabled') throw new ApiError('ACCOUNT_DISABLED', '账号已被平台禁用，请联系管理员')
  if (user.role !== sessionScope) {
    const scopeName =
      sessionScope === 'merchant' ? '商家工作台' : sessionScope === 'admin' ? '平台管理端' : '顾客端'
    throw new ApiError('WRONG_APP', `该账号无权登录${scopeName}`)
  }
  if (sessionScope === 'admin') {
    // The local demo can still be opened offline, but it cannot place a cloud order.
    await openOrderSession(phone, password).catch(() => {})
  }
  writeSession(sessionScope, user.id)
  return user
}

export async function logout(): Promise<void> {
  await sleep(80)
  writeSession(sessionScope, null)
  if (sessionScope === 'admin') closeOrderSession()
}

export function currentUser(): User | null {
  const id = readSession(sessionScope)
  if (!id) return null
  const user = readDB().users.find((u) => u.id === id) ?? null
  return user && user.role === sessionScope ? user : null
}

export function demoAccounts() {
  return [
    { role: 'customer' as const, phone: '13800000001', password: '123456', label: '顾客 · 林小满' },
    { role: 'merchant' as const, phone: '13900000001', password: '123456', label: '商家 · 灯语家居' },
    { role: 'admin' as const, phone: '13700000001', password: '123456', label: '平台 · 周明' },
  ]
}

/* ------------------------------------------------------------------ 目录 */

export async function getCategories() {
  await latency()
  return readDB().categories
}

export type SortKey = 'recommend' | 'sales' | 'priceAsc' | 'priceDesc' | 'newest'

export interface SearchQuery {
  keyword?: string
  categoryId?: string
  space?: string
  style?: string
  colorTemp?: string
  power?: string
  priceMin?: number
  priceMax?: number
  sort?: SortKey
}

export async function searchProducts(query: SearchQuery = {}): Promise<Card[]> {
  await latency()
  const db = readDB()
  let items = allProductCards(db)
  const kw = query.keyword?.trim().toLowerCase()
  if (kw) {
    items = items.filter(
      (p) =>
        p.title.toLowerCase().includes(kw) ||
        p.subtitle.toLowerCase().includes(kw) ||
        p.brand.toLowerCase().includes(kw) ||
        p.style.includes(query.keyword!.trim()) ||
        p.space.includes(query.keyword!.trim()),
    )
  }
  if (query.categoryId) items = items.filter((p) => p.categoryId === query.categoryId)
  if (query.space) items = items.filter((p) => p.space === query.space)
  if (query.style) items = items.filter((p) => p.style === query.style)
  if (query.colorTemp) items = items.filter((p) => p.colorTemps.includes(query.colorTemp!))
  if (query.power) items = items.filter((p) => p.powers.includes(query.power!))
  if (query.priceMin != null) items = items.filter((p) => p.maxPrice >= query.priceMin!)
  if (query.priceMax != null) items = items.filter((p) => p.minPrice <= query.priceMax!)

  const sort = query.sort ?? 'recommend'
  items = [...items].sort((a, b) => {
    if (sort === 'sales') return b.sales - a.sales
    if (sort === 'priceAsc') return a.minPrice - b.minPrice
    if (sort === 'priceDesc') return b.minPrice - a.minPrice
    if (sort === 'newest') return b.id.localeCompare(a.id)
    return b.sales * 0.6 + b.merchantCount * 40 - (a.sales * 0.6 + a.merchantCount * 40)
  })
  return items
}

export interface ProductDetail {
  spu: Spu
  merchant: Merchant
  skus: SkuSellableView[]
  reviews: Review[]
  rating: number
}

export async function getProduct(id: string): Promise<ProductDetail> {
  await latency()
  const db = readDB()
  const spu = db.spus.find((s) => s.id === id)
  if (!spu) throw new ApiError('NOT_FOUND', '商品不存在或已下架')
  const merchant = db.merchants.find((m) => m.id === spu.merchantId)
  if (!merchant) throw new ApiError('NOT_FOUND', '商品所属商家不存在')
  return {
    spu,
    merchant,
    skus: sellableSkus(spu, db),
    reviews: db.reviews.filter((r) => r.spuId === spu.id && r.status === 'visible'),
    rating: avgRating(db, spu.id),
  }
}

export async function getRelated(id: string): Promise<Card[]> {
  await latency()
  const db = readDB()
  const spu = db.spus.find((s) => s.id === id)
  if (!spu) return []
  return allProductCards(db)
    .filter((p) => p.id !== id && (p.categoryId === spu.categoryId || p.space === spu.space))
    .slice(0, 4)
}

/** 图搜候选池：只取“已上架 + 有效报价”的商品，视觉相似度在浏览器本地计算 */
export async function getImageSearchCandidates(): Promise<{ hits: Omit<ImageSearchHit, 'similarity' | 'reason'>[] }> {
  await latency()
  const db = readDB()
  const hits: Omit<ImageSearchHit, 'similarity' | 'reason'>[] = []
  db.spus.forEach((spu) => {
    const skus = sellableSkus(spu, db)
    if (!skus.length) return
    hits.push({ spu, sku: skus[0] })
  })
  return { hits }
}

export interface CheckoutInfo {
  spu: Spu
  sku: Spu['skus'][number]
  offer: Offer
  merchant: Merchant
  addresses: Address[]
}

/** 确认订单页所需的核价信息：一次性取回商品、SKU、报价、商家与本人地址 */
export async function getCheckoutInfo(offerId: string): Promise<CheckoutInfo> {
  await latency()
  const user = requireCustomer()
  const db = readDB()
  const offer = db.offers.find((o) => o.id === offerId)
  if (!offer) throw new ApiError('NOT_FOUND', '报价不存在或已被商家撤回')
  const spu = db.spus.find((s) => s.id === offer.spuId)
  const sku = spu?.skus.find((s) => s.id === offer.skuId)
  const merchant = db.merchants.find((m) => m.id === offer.merchantId)
  if (!spu || !sku || !merchant) throw new ApiError('NOT_FOUND', '商品信息不完整，请返回重新选择')
  return {
    spu,
    sku,
    offer,
    merchant,
    addresses: db.addresses.filter((a) => a.customerId === user.id),
  }
}

/* ------------------------------------------------------------------ 订单 */

export interface CreateOrderInput {
  spuId: string
  skuId: string
  offerId: string
  qty: number
  addressId: string
  clientToken?: string
}

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  await latency()
  const user = requireCustomer()
  const db = readDB()
  const spu = db.spus.find((s) => s.id === input.spuId)
  const sku = spu?.skus.find((s) => s.id === input.skuId)
  const offer = db.offers.find((o) => o.id === input.offerId)
  const address = db.addresses.find((a) => a.id === input.addressId && a.customerId === user.id)
  if (!spu || !sku) throw new ApiError('NOT_FOUND', '商品规格不存在，请刷新后重试')
  if (!address) throw new ApiError('VALIDATION_ERROR', '请选择有效的收货地址')
  if (!offer || offer.skuId !== sku.id) throw new ApiError('NOT_FOUND', '商家报价不存在')
  if (spu.status !== 'on_sale') throw new ApiError('PRODUCT_UNAVAILABLE', '该商品已下架，暂时无法下单')
  if (db.merchants.find((m) => m.id === spu.merchantId)?.status !== 'approved')
    throw new ApiError('PRODUCT_UNAVAILABLE', '该商家的经营资质当前不可用')
  if (!isOfferSellable(offer))
    throw new ApiError('OFFER_EXPIRED', '该报价已失效，请重新选择规格或商家报价')
  if (!Number.isInteger(input.qty) || input.qty < 1) throw new ApiError('VALIDATION_ERROR', '购买数量至少为 1')
  if (offer.stock < input.qty)
    throw new ApiError('OUT_OF_STOCK', `库存仅剩 ${offer.stock} 件，请调整数量`)

  if (input.clientToken) {
    const dup = db.orders.find((o) => o.clientToken === input.clientToken)
    if (dup) return dup
  }

  const merchant = db.merchants.find((m) => m.id === offer.merchantId)!
  const at = nowIso()
  const order: Order = {
    id: uid('ord'),
    no: `LM${at.slice(0, 10).replace(/-/g, '')}${String(db.orders.length + 1).padStart(4, '0')}`,
    customerId: user.id,
    customerName: user.name,
    merchantId: merchant.id,
    merchantName: merchant.brand,
    items: [
      {
        id: uid('item'),
        spuId: spu.id,
        skuId: sku.id,
        offerId: offer.id,
        merchantId: merchant.id,
        merchantName: merchant.brand,
        title: spu.title,
        image: spu.images[0],
        skuLabel: sku.label,
        unitPrice: offer.price,
        qty: input.qty,
        reviewed: false,
      },
    ],
    amount: offer.price * input.qty,
    address: {
      receiver: address.receiver,
      phone: address.phone,
      region: address.region,
      detail: address.detail,
    },
    status: 'pending_payment',
    timeline: [
      { at, status: 'created', text: '提交订单，成交快照已锁定，等待支付', operator: '顾客' },
    ],
    ship: null,
    payment: null,
    payDeadline: new Date(Date.now() + PAYMENT_TTL_MS).toISOString(),
    cancelReason: null,
    createdAt: at,
    updatedAt: at,
    clientToken: input.clientToken,
  }
  offer.stock -= input.qty
  db.orders.unshift(order)
  writeDB(db)
  return order
}

/** 支付有效期：15 分钟，超时自动取消并释放库存（演示用，可配置） */
export const PAYMENT_TTL_MS = 15 * 60 * 1000

export const paymentMethodLabels: Record<PaymentMethod, string> = {
  wechat: '微信支付',
  alipay: '支付宝',
  card: '银行卡',
}

/**
 * 模拟收银台：校验订单、金额与有效期后写入支付记录。
 * 真实接入时，这里应改为「创建预支付单 → 跳转/唤起第三方收银台 → 异步回调验签」，
 * 前端绝不能自行把订单改成已支付（见 README「接真实支付」一节）。
 */
export async function payOrder(orderId: string, method: PaymentMethod): Promise<Order> {
  await sleep(900)
  const user = requireCustomer()
  const db = readDB()
  expireUnpaidOrders(db)
  applyOrderTimeouts(db)
  const order = db.orders.find((o) => o.id === orderId)
  if (!order) throw new ApiError('NOT_FOUND', '订单不存在')
  if (order.customerId !== user.id) throw new ApiError('PERMISSION_DENIED', '只能支付自己的订单')
  if (order.status !== 'pending_payment') {
    // 已支付的正常订单重复支付直接返回原结果；已取消订单不允许再次支付
    if (order.payment && order.status !== 'cancelled') return order
    throw new ApiError('INVALID_STATE', order.status === 'cancelled' ? '订单已取消，不能支付' : '当前订单状态不支持支付')
  }
  if (order.payDeadline && new Date(order.payDeadline).getTime() < Date.now())
    throw new ApiError('PAYMENT_TIMEOUT', '支付超时，订单已自动取消，请重新下单')
  if (!paymentMethodLabels[method]) throw new ApiError('VALIDATION_ERROR', '请选择支付方式')

  const at = nowIso()
  order.payment = {
    method,
    methodLabel: paymentMethodLabels[method],
    transactionId: `PAY${at.replace(/\D/g, '').slice(2, 14)}${Math.floor(Math.random() * 90 + 10)}`,
    amount: order.amount,
    paidAt: at,
    sandbox: true,
  }
  order.status = 'pending_confirm'
  order.payDeadline = null
  order.updatedAt = at
  order.timeline.push(
    { at, status: 'paid', text: '支付成功，等待商家确认', operator: paymentMethodLabels[method] },
    { at, status: 'pending_confirm', text: '商家将尽快确认订单', operator: '系统' },
  )
  writeDB(db)
  return order
}

/** 待支付超时订单自动取消并释放库存；在读取订单相关数据时惰性执行 */
const expireUnpaidOrders = (db: DB) => {
  let changed = false
  const now = Date.now()
  db.orders.forEach((order) => {
    if (order.status !== 'pending_payment' || !order.payDeadline) return
    if (new Date(order.payDeadline).getTime() > now) return
    order.items.forEach((item) => {
      const offer = db.offers.find((o) => o.id === item.offerId)
      if (offer) offer.stock += item.qty
    })
    order.status = 'cancelled'
    order.cancelReason = '支付超时，订单自动取消，库存已释放'
    order.updatedAt = new Date(now).toISOString()
    order.timeline.push({
      at: order.updatedAt,
      status: 'cancelled',
      text: order.cancelReason,
      operator: '系统',
    })
    changed = true
  })
  if (changed) writeDB(db)
}

/** 订单 SLA：待确认 24h、待发货 48h、已发货 7 天自动完成；仅对新流程订单生效 */
const ORDER_TIMEOUTS = {
  confirmMs: 24 * 60 * 60 * 1000,
  shipMs: 48 * 60 * 60 * 1000,
  receiptMs: 7 * 24 * 60 * 60 * 1000,
}

const ageMs = (value: string | null | undefined, now: number) => {
  if (!value) return 0
  const at = new Date(value).getTime()
  return Number.isFinite(at) ? now - at : 0
}

const applyOrderTimeouts = (db: DB) => {
  let changed = false
  const now = Date.now()
  const at = new Date(now).toISOString()
  const log = (order: Order, before: string, after: string, action: string, note: string) => {
    db.auditLogs.unshift({
      id: uid('log'),
      at,
      operatorId: 'system',
      operatorName: '系统',
      action,
      targetType: 'order',
      targetId: order.id,
      targetLabel: order.no,
      before,
      after,
      note,
    })
  }
  const cancel = (order: Order, reason: string) => {
    const before = order.status
    order.items.forEach((item) => {
      const offer = db.offers.find((o) => o.id === item.offerId)
      if (offer) offer.stock += item.qty
    })
    order.status = 'cancelled'
    order.cancelReason = reason
    order.updatedAt = at
    order.timeline.push({ at, status: 'cancelled', text: reason, operator: '系统' })
    log(order, before, 'cancelled', '订单超时自动取消', reason)
    changed = true
  }
  db.orders.forEach((order) => {
    if (order.stockManaged || !order.timeoutEnabled || order.status === 'cancelled' || order.status === 'completed') return
    if (order.status === 'pending_confirm' && ageMs(order.createdAt, now) > ORDER_TIMEOUTS.confirmMs) {
      cancel(order, '商家超时未确认，订单自动取消，库存已释放')
      return
    }
    if (order.status === 'pending_ship' && ageMs(order.updatedAt, now) > ORDER_TIMEOUTS.shipMs) {
      cancel(order, '商家超时未发货，订单自动取消，库存已释放')
      return
    }
    if (order.status === 'shipped' && ageMs(order.ship?.shippedAt || order.updatedAt, now) > ORDER_TIMEOUTS.receiptMs) {
      const before = order.status
      order.status = 'completed'
      order.updatedAt = at
      order.timeline.push({ at, status: 'completed', text: '发货 7 天未确认收货，系统自动完成订单', operator: '系统' })
      log(order, before, 'completed', '订单超时自动完成', '发货 7 天未确认收货')
      changed = true
    }
  })
  if (changed) writeDB(db)
}

export async function listMyOrders(): Promise<Order[]> {
  await latency()
  const user = requireCustomer()
  const db = readDB()
  expireUnpaidOrders(db)
  applyOrderTimeouts(db)
  return db.orders
    .filter((o) => o.customerId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function getOrder(id: string): Promise<Order & { reviews: Review[] }> {
  await latency()
  const user = requireUser()
  const db = readDB()
  expireUnpaidOrders(db)
  applyOrderTimeouts(db)
  const order = db.orders.find((o) => o.id === id)
  if (!order) throw new ApiError('NOT_FOUND', '订单不存在')
  if (user.role === 'customer' && order.customerId !== user.id)
    throw new ApiError('PERMISSION_DENIED', '无权查看他人的订单')
  if (user.role === 'merchant' && order.merchantId !== user.merchantId)
    throw new ApiError('PERMISSION_DENIED', '只能查看本商家的订单')
  const reviews = db.reviews.filter((r) => r.orderId === id && r.customerId === order.customerId)
  return Object.assign({}, order, { reviews })
}

export async function cancelOrder(id: string, reason = '顾客取消'): Promise<Order> {
  await latency()
  const user = requireCustomer()
  const db = readDB()
  expireUnpaidOrders(db)
  applyOrderTimeouts(db)
  const order = db.orders.find((o) => o.id === id)
  if (!order) throw new ApiError('NOT_FOUND', '订单不存在')
  if (order.customerId !== user.id) throw new ApiError('PERMISSION_DENIED', '无权操作该订单')
  if (!['pending_payment', 'pending_confirm'].includes(order.status))
    throw new ApiError('INVALID_STATE', '商家已确认订单，发货前如需取消请联系商家')

  order.items.forEach((item) => {
    const offer = db.offers.find((o) => o.id === item.offerId)
    if (offer) offer.stock += item.qty
  })
  const refundNote = order.payment ? '，支付款项将按原路退回（模拟）' : ''
  order.status = 'cancelled'
  order.cancelReason = reason
  order.payDeadline = null
  order.updatedAt = nowIso()
  order.timeline.push({
    at: order.updatedAt,
    status: 'cancelled',
    text: `${reason}${refundNote}，库存已释放`,
    operator: '顾客',
  })
  writeDB(db)
  return order
}

export async function confirmReceipt(id: string): Promise<Order> {
  await latency()
  const user = requireCustomer()
  const db = readDB()
  const order = db.orders.find((o) => o.id === id)
  if (!order) throw new ApiError('NOT_FOUND', '订单不存在')
  if (order.customerId !== user.id) throw new ApiError('PERMISSION_DENIED', '无权操作该订单')
  if (order.status !== 'shipped') throw new ApiError('INVALID_STATE', '当前订单状态不支持确认收货')
  order.status = 'completed'
  order.updatedAt = nowIso()
  order.timeline.push({
    at: order.updatedAt,
    status: 'completed',
    text: '顾客确认收货，订单完成',
    operator: '顾客',
  })
  writeDB(db)
  return order
}

export interface ReviewInput {
  orderId: string
  orderItemId: string
  rating: number
  content: string
}

export async function submitReview(input: ReviewInput): Promise<Review> {
  await latency()
  const user = requireCustomer()
  const db = readDB()
  const order = db.orders.find((o) => o.id === input.orderId)
  if (!order) throw new ApiError('NOT_FOUND', '订单不存在')
  if (order.customerId !== user.id) throw new ApiError('PERMISSION_DENIED', '只能评价自己的订单')
  if (order.status !== 'completed') throw new ApiError('INVALID_STATE', '订单完成后才能评价')
  const item = order.items.find((i) => i.id === input.orderItemId)
  if (!item) throw new ApiError('NOT_FOUND', '订单商品不存在')
  if (item.reviewed) throw new ApiError('DUPLICATE_REVIEW', '该商品已评价过了')
  if (input.rating < 1 || input.rating > 5) throw new ApiError('VALIDATION_ERROR', '请选择 1–5 星评分')
  if (input.content.trim().length < 5) throw new ApiError('VALIDATION_ERROR', '评价内容至少 5 个字')

  const review: Review = {
    id: uid('rev'),
    orderId: order.id,
    orderItemId: item.id,
    spuId: item.spuId,
    customerId: user.id,
    customerName: user.name,
    rating: input.rating,
    content: input.content.trim(),
    createdAt: nowIso(),
    status: 'visible',
  }
  item.reviewed = true
  db.reviews.unshift(review)
  writeDB(db)
  return review
}

export async function followUpReview(
  reviewId: string,
  input: { content: string; images?: string[]; videos?: string[] },
): Promise<Review> {
  await latency()
  const user = requireCustomer()
  const db = readDB()
  const review = db.reviews.find((r) => r.id === reviewId && r.customerId === user.id)
  if (!review) throw new ApiError('NOT_FOUND', '评价不存在')
  if (review.followUp) throw new ApiError('DUPLICATE_REVIEW', '已经追评过了')
  const age = Date.now() - new Date(review.createdAt).getTime()
  if (!Number.isFinite(age) || age > 15 * 24 * 60 * 60 * 1000) {
    throw new ApiError('INVALID_STATE', '超过 15 天，不能追评')
  }
  const content = input.content.trim()
  if (content.length < 5) throw new ApiError('VALIDATION_ERROR', '追评内容至少 5 个字')
  review.followUp = {
    content,
    images: Array.isArray(input.images) ? input.images : [],
    videos: Array.isArray(input.videos) ? input.videos : [],
    createdAt: nowIso(),
  }
  writeDB(db)
  return review
}

/* ------------------------------------------------------------------ 地址 */

export async function listAddresses(): Promise<Address[]> {
  await latency()
  const user = requireCustomer()
  return readDB().addresses.filter((a) => a.customerId === user.id)
}

export type AddressInput = Omit<Address, 'id' | 'customerId' | 'isDefault'> & { isDefault?: boolean }

export async function saveAddress(input: AddressInput & { id?: string }): Promise<Address> {
  await latency()
  const user = requireCustomer()
  const db = readDB()
  if (!input.receiver.trim()) throw new ApiError('VALIDATION_ERROR', '请填写收货人')
  if (!/^1[3-9]\d{9}$/.test(input.phone.replace(/\s/g, '')) && !input.phone.includes('*'))
    throw new ApiError('VALIDATION_ERROR', '手机号格式不正确')
  if (!input.region.trim() || !input.detail.trim()) throw new ApiError('VALIDATION_ERROR', '请填写完整地址')

  let address: Address
  const mine = db.addresses.filter((a) => a.customerId === user.id)
  if (input.id) {
    const found = mine.find((a) => a.id === input.id)
    if (!found) throw new ApiError('PERMISSION_DENIED', '只能修改本人的地址')
    found.receiver = input.receiver
    found.phone = input.phone
    found.region = input.region
    found.detail = input.detail
    address = found
  } else {
    address = {
      id: uid('addr'),
      customerId: user.id,
      receiver: input.receiver,
      phone: input.phone,
      region: input.region,
      detail: input.detail,
      isDefault: mine.length === 0,
    }
    db.addresses.push(address)
  }
  if (input.isDefault) {
    mine.forEach((a) => {
      a.isDefault = a.id === address.id
    })
  }
  writeDB(db)
  return address
}

export async function removeAddress(id: string): Promise<void> {
  await latency()
  const user = requireCustomer()
  const db = readDB()
  const idx = db.addresses.findIndex((a) => a.id === id && a.customerId === user.id)
  if (idx < 0) throw new ApiError('PERMISSION_DENIED', '只能删除本人的地址')
  db.addresses.splice(idx, 1)
  writeDB(db)
}

/* ------------------------------------------------------------------ 商家端 */

export interface MerchantContext {
  user: User
  merchant: Merchant
}

export async function getMerchantContext(): Promise<MerchantContext> {
  await latency()
  const { user, merchant } = requireMerchant()
  return { user, merchant }
}

export async function submitQualification(input: {
  brand: string
  contactName: string
  contactPhone: string
  licenseNo: string
}): Promise<Merchant> {
  await latency()
  const { merchant } = requireMerchant()
  if (merchant.status === 'approved')
    throw new ApiError('INVALID_STATE', '资质已通过，如需变更企业主体请联系平台')
  if (!input.brand.trim() || !input.contactName.trim() || !input.licenseNo.trim())
    throw new ApiError('VALIDATION_ERROR', '请填写完整的主体信息')
  if (!/^[0-9A-Z]{15,18}$/.test(input.licenseNo.trim()))
    throw new ApiError('VALIDATION_ERROR', '统一社会信用代码应为 15–18 位字母数字')
  const db = readDB()
  const target = db.merchants.find((m) => m.id === merchant.id)!
  target.brand = input.brand.trim()
  target.contactName = input.contactName.trim()
  target.contactPhone = input.contactPhone.trim()
  target.licenseNo = input.licenseNo.trim()
  target.status = 'pending'
  target.submittedAt = nowIso()
  target.reviewedAt = null
  target.reviewNote = null
  target.history.push({
    at: target.submittedAt,
    action: 'submit',
    operator: `商家 · ${input.contactName}`,
    note: '提交入驻资质，等待平台审核',
  })
  writeDB(db)
  return target
}

export interface MerchantProductRow {
  spu: Spu
  minPrice: number | null
  offerCount: number
  activeOfferCount: number
  totalStock: number
}

export async function listMerchantProducts(): Promise<MerchantProductRow[]> {
  await latency()
  const { merchant } = requireMerchant()
  const db = readDB()
  return db.spus
    .filter((s) => s.merchantId === merchant.id)
    .map((spu) => {
      const own = db.offers.filter((o) => o.spuId === spu.id && o.merchantId === merchant.id)
      const active = own.filter((o) => isOfferSellable(o))
      return {
        spu,
        minPrice: active.length ? Math.min(...active.map((o) => o.price)) : null,
        offerCount: own.length,
        activeOfferCount: active.length,
        totalStock: own.reduce((sum, o) => sum + o.stock, 0),
      }
    })
    .sort((a, b) => b.spu.updatedAt.localeCompare(a.spu.updatedAt))
}

export async function getMerchantProduct(id: string): Promise<{
  spu: Spu
  offers: Offer[]
}> {
  await latency()
  const { merchant } = requireMerchant()
  const db = readDB()
  const spu = db.spus.find((s) => s.id === id && s.merchantId === merchant.id)
  if (!spu) throw new ApiError('NOT_FOUND', '商品不存在或不属于当前商家')
  return { spu, offers: db.offers.filter((o) => o.spuId === id && o.merchantId === merchant.id) }
}

export interface ProductDraftInput {
  id?: string
  title: string
  subtitle: string
  categoryId: string
  space: string
  style: string
  description: string
  features: string[]
  /** 商家上传的商品图片（data URL 或 /img 路径），第一张为主图 */
  images: string[]
  skus: { id?: string; power: string; colorTemp: string; size: string; material: string }[]
}

const skuLabel = (s: { power: string; colorTemp: string; size: string; material: string }) =>
  [s.power, s.colorTemp, s.size, s.material].filter(Boolean).join(' · ')

export async function saveProductDraft(input: ProductDraftInput): Promise<Spu> {
  await latency()
  const { merchant } = requireMerchant()
  if (merchant.status !== 'approved')
    throw new ApiError('MERCHANT_NOT_APPROVED', '商家资质尚未通过，暂不能提交商品')
  if (!input.title.trim()) throw new ApiError('VALIDATION_ERROR', '请填写商品名称')
  if (!input.skus.length) throw new ApiError('VALIDATION_ERROR', '至少需要添加一个 SKU 规格')
  input.skus.forEach((s, i) => {
    if (!s.power || !s.colorTemp || !s.size || !s.material)
      throw new ApiError('VALIDATION_ERROR', `第 ${i + 1} 个 SKU 的功率/色温/尺寸/材质必须填写完整`)
  })
  if (!input.images.length) throw new ApiError('VALIDATION_ERROR', '请至少上传一张商品图片')
  if (input.images.length > 6) throw new ApiError('VALIDATION_ERROR', '商品图片最多 6 张')
  input.images.forEach((src) => {
    if (!src.trim()) throw new ApiError('VALIDATION_ERROR', '商品图片不能为空')
  })

  const db = readDB()
  const at = nowIso()

  if (input.id) {
    const spu = db.spus.find((s) => s.id === input.id && s.merchantId === merchant.id)
    if (!spu) throw new ApiError('NOT_FOUND', '商品不存在或不属于当前商家')
    if (spu.status === 'pending') throw new ApiError('INVALID_STATE', '商品审核中，暂不能编辑')
    if (spu.status === 'on_sale') throw new ApiError('INVALID_STATE', '已上架商品请先下架再编辑')
    const keptSkuIds = new Set(input.skus.map((s) => s.id).filter(Boolean) as string[])
    // 删除 SKU 时同步清理其报价，避免留下悬空报价
    db.offers = db.offers.filter((o) => o.spuId !== spu.id || !o.skuId || keptSkuIds.has(o.skuId))
    spu.title = input.title.trim()
    spu.subtitle = input.subtitle.trim()
    spu.categoryId = input.categoryId
    spu.space = input.space
    spu.style = input.style
    spu.description = input.description.trim()
    spu.features = input.features.filter((f) => f.trim())
    spu.images = [...input.images]
    spu.skus = input.skus.map((s) => ({
      id: s.id ?? uid(`${spu.id}-sku`),
      spuId: spu.id,
      label: skuLabel(s),
      spec: { power: s.power, colorTemp: s.colorTemp, size: s.size, material: s.material },
    }))
    if (spu.status === 'rejected') spu.status = 'draft'
    spu.reviewNote = spu.status === 'draft' ? null : spu.reviewNote
    spu.updatedAt = at
    writeDB(db)
    return spu
  }

  const category = db.categories.find((c) => c.id === input.categoryId)
  const id = uid('spu')
  const spu: Spu = {
    id,
    merchantId: merchant.id,
    title: input.title.trim(),
    subtitle: input.subtitle.trim(),
    brand: merchant.brand,
    categoryId: input.categoryId,
    space: input.space,
    style: input.style,
    images: [...input.images],
    description: input.description.trim(),
    features: input.features.filter((f) => f.trim()),
    skus: input.skus.map((s, i) => ({
      id: uid(`${id}-sku-${i + 1}`),
      spuId: id,
      label: skuLabel(s),
      spec: { power: s.power, colorTemp: s.colorTemp, size: s.size, material: s.material },
    })),
    status: 'draft',
    reviewNote: null,
    createdAt: at,
    updatedAt: at,
    sales: 0,
  }
  if (!category) throw new ApiError('VALIDATION_ERROR', '请选择商品分类')
  db.spus.unshift(spu)
  writeDB(db)
  return spu
}

export async function submitProductForReview(id: string): Promise<Spu> {
  await latency()
  const { merchant } = requireMerchant()
  const db = readDB()
  const spu = db.spus.find((s) => s.id === id && s.merchantId === merchant.id)
  if (!spu) throw new ApiError('NOT_FOUND', '商品不存在')
  if (merchant.status !== 'approved') throw new ApiError('MERCHANT_NOT_APPROVED', '商家资质未通过，不能送审商品')
  if (!['draft', 'rejected'].includes(spu.status))
    throw new ApiError('INVALID_STATE', '只有草稿或被驳回的商品可以送审')
  if (!spu.skus.length) throw new ApiError('VALIDATION_ERROR', '至少需要一个 SKU 才能送审')
  spu.status = 'pending'
  spu.updatedAt = nowIso()
  writeDB(db)
  return spu
}

export async function merchantSetRecycled(id: string, recycled: boolean): Promise<Spu> {
  await latency()
  const { merchant } = requireMerchant()
  const db = readDB()
  const spu = db.spus.find((s) => s.id === id && s.merchantId === merchant.id)
  if (!spu) throw new ApiError('NOT_FOUND', '商品不存在')
  spu.recycled = recycled
  if (recycled && spu.status === 'on_sale') spu.status = 'off_sale'
  spu.updatedAt = nowIso()
  writeDB(db)
  return spu
}

export interface MerchantReviewRow {
  review: Review
  spu: Spu
}

export async function listMerchantReviews(): Promise<MerchantReviewRow[]> {
  await latency()
  const { merchant } = requireMerchant()
  const db = readDB()
  const mine = new Set(db.spus.filter((s) => s.merchantId === merchant.id).map((s) => s.id))
  return db.reviews
    .filter((r) => mine.has(r.spuId))
    .map((review) => ({ review, spu: db.spus.find((s) => s.id === review.spuId)! }))
    .filter((row) => Boolean(row.spu))
    .sort((a, b) => b.review.createdAt.localeCompare(a.review.createdAt))
}

export async function setProductOnSale(id: string, onSale: boolean): Promise<Spu> {
  await latency()
  const { merchant } = requireMerchant()
  const db = readDB()
  const spu = db.spus.find((s) => s.id === id && s.merchantId === merchant.id)
  if (!spu) throw new ApiError('NOT_FOUND', '商品不存在')
  if (onSale) {
    if (spu.status !== 'approved') throw new ApiError('INVALID_STATE', '只有审核通过的商品可以上架')
    const activeOffers = db.offers.filter(
      (o) => o.spuId === spu.id && o.merchantId === merchant.id && isOfferSellable(o),
    )
    if (!activeOffers.length)
      throw new ApiError('NO_ACTIVE_OFFER', '上架前需要至少一条生效中的报价，请先到「规格与报价」提交报价')
    spu.status = 'on_sale'
  } else {
    if (spu.status !== 'on_sale') throw new ApiError('INVALID_STATE', '当前商品不是上架状态')
    spu.status = 'off_sale'
  }
  spu.updatedAt = nowIso()
  writeDB(db)
  return spu
}

export interface SkuOfferBoardRow {
  sku: Spu['skus'][number]
  offers: {
    id: string
    merchantName: string
    merchantId: string
    price: number
    stock: number
    unit?: string
    status: Offer['status']
    sellable: boolean
    validTo: string
    isMine: boolean
  }[]
}

/** 商品维度报价看板：按 SKU 分组展示所有商家的报价（对应附件二的“每个 SKU 下展示所有商家报价”） */
export async function getSpuOfferBoard(spuId: string): Promise<SkuOfferBoardRow[]> {
  await latency()
  const { merchant } = requireMerchant()
  const db = readDB()
  const spu = db.spus.find((s) => s.id === spuId && s.merchantId === merchant.id)
  if (!spu) throw new ApiError('NOT_FOUND', '商品不存在或不属于当前商家')
  return spu.skus.map((sku) => ({
    sku,
    offers: db.offers
      .filter((o) => o.spuId === spuId && o.skuId === sku.id)
      .map((o) => ({
        id: o.id,
        merchantId: o.merchantId,
        merchantName: db.merchants.find((m) => m.id === o.merchantId)?.brand ?? '未知商家',
        price: o.price,
        stock: o.stock,
        unit: o.unit === '个' ? '个' : '件',
        status: o.status,
        sellable: isOfferSellable(o),
        validTo: o.validTo,
        isMine: o.merchantId === merchant.id,
      }))
      .sort((a, b) => a.price - b.price),
  }))
}

export interface MerchantOfferRow {
  offer: Offer
  spu: Spu
  skuLabel: string
  sellable: boolean
}

export async function listMerchantOffers(): Promise<MerchantOfferRow[]> {
  await latency()
  const { merchant } = requireMerchant()
  const db = readDB()
  return db.offers
    .filter((o) => o.merchantId === merchant.id)
    .map((offer) => {
      const spu = db.spus.find((s) => s.id === offer.spuId)!
      const sku = spu?.skus.find((s) => s.id === offer.skuId)
      return { offer, spu, skuLabel: sku?.label ?? '—', sellable: isOfferSellable(offer) }
    })
    .filter((row) => Boolean(row.spu))
    .sort((a, b) => a.offer.validTo.localeCompare(b.offer.validTo))
}

export interface OfferInput {
  id?: string
  spuId: string
  skuId: string
  price: number
  stock: number
  validTo: string
}

export async function upsertOffer(input: OfferInput): Promise<Offer> {
  await latency()
  const { merchant } = requireMerchant()
  if (merchant.status !== 'approved') throw new ApiError('MERCHANT_NOT_APPROVED', '商家资质未通过，不能维护报价')
  const db = readDB()
  const spu = db.spus.find((s) => s.id === input.spuId && s.merchantId === merchant.id)
  if (!spu) throw new ApiError('NOT_FOUND', '商品不存在')
  if (!spu.skus.some((s) => s.id === input.skuId)) throw new ApiError('NOT_FOUND', 'SKU 不存在')
  if (!(input.price > 0)) throw new ApiError('VALIDATION_ERROR', '报价金额必须大于 0')
  if (!Number.isFinite(input.stock) || input.stock < 0) throw new ApiError('VALIDATION_ERROR', '库存不能为负')
  if (new Date(input.validTo).getTime() <= Date.now())
    throw new ApiError('VALIDATION_ERROR', '有效期必须晚于当前时间')

  if (input.id) {
    const offer = db.offers.find((o) => o.id === input.id && o.merchantId === merchant.id)
    if (!offer) throw new ApiError('NOT_FOUND', '报价不存在或不属于当前商家')
    if (offer.status === 'pending') throw new ApiError('INVALID_STATE', '报价审核中，暂不能修改')
    offer.price = input.price
    offer.stock = input.stock
    offer.validTo = input.validTo
    offer.status = 'draft'
    offer.reviewNote = null
    writeDB(db)
    return offer
  }

  const existing = db.offers.find(
    (o) => o.spuId === input.spuId && o.skuId === input.skuId && o.merchantId === merchant.id,
  )
  if (existing && existing.status !== 'draft') {
    // BR-04：新报价生效与旧报价失效应原子完成；这里先让旧报价进入草稿态，待新报价审核通过时失效
    existing.status = 'draft'
    existing.price = input.price
    existing.stock = input.stock
    existing.validTo = input.validTo
    existing.reviewNote = null
    writeDB(db)
    return existing
  }
  if (existing) {
    existing.price = input.price
    existing.stock = input.stock
    existing.validTo = input.validTo
    existing.reviewNote = null
    writeDB(db)
    return existing
  }
  const offer: Offer = {
    id: uid('offer'),
    spuId: input.spuId,
    skuId: input.skuId,
    merchantId: merchant.id,
    price: input.price,
    stock: input.stock,
    validFrom: new Date().toISOString().slice(0, 10),
    validTo: input.validTo,
    status: 'draft',
    reviewNote: null,
    submittedAt: null,
    reviewedAt: null,
  }
  db.offers.push(offer)
  writeDB(db)
  return offer
}

export async function submitOfferForReview(id: string): Promise<Offer> {
  await latency()
  const { merchant } = requireMerchant()
  const db = readDB()
  const offer = db.offers.find((o) => o.id === id && o.merchantId === merchant.id)
  if (!offer) throw new ApiError('NOT_FOUND', '报价不存在')
  if (offer.status !== 'draft') throw new ApiError('INVALID_STATE', '只有草稿状态的报价可以送审')
  const spu = db.spus.find((s) => s.id === offer.spuId)!
  if (!['approved', 'on_sale'].includes(spu.status))
    throw new ApiError('INVALID_STATE', '商品审核通过后才能提交报价')
  offer.status = 'pending'
  offer.submittedAt = nowIso()
  writeDB(db)
  return offer
}

export async function listMerchantOrders(): Promise<Order[]> {
  await latency()
  const { merchant } = requireMerchant()
  const db = readDB()
  expireUnpaidOrders(db)
  applyOrderTimeouts(db)
  return db.orders
    .filter((o) => o.merchantId === merchant.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function merchantConfirmOrder(id: string): Promise<Order> {
  await latency()
  const { merchant } = requireMerchant()
  const db = readDB()
  const order = db.orders.find((o) => o.id === id && o.merchantId === merchant.id)
  if (!order) throw new ApiError('NOT_FOUND', '订单不存在或不属于当前商家')
  if (order.status !== 'pending_confirm') throw new ApiError('INVALID_STATE', '只有待确认订单可以确认')
  order.status = 'pending_ship'
  order.updatedAt = nowIso()
  order.timeline.push({ at: order.updatedAt, status: 'pending_ship', text: '商家确认订单，准备发货', operator: merchant.brand })
  writeDB(db)
  return order
}

export async function merchantRejectOrder(id: string, reason: string): Promise<Order> {
  await latency()
  const { merchant } = requireMerchant()
  if (!reason.trim()) throw new ApiError('VALIDATION_ERROR', '请填写拒绝原因')
  const db = readDB()
  const order = db.orders.find((o) => o.id === id && o.merchantId === merchant.id)
  if (!order) throw new ApiError('NOT_FOUND', '订单不存在或不属于当前商家')
  if (order.status !== 'pending_confirm') throw new ApiError('INVALID_STATE', '只有待确认订单可以拒绝')
  order.items.forEach((item) => {
    const offer = db.offers.find((o) => o.id === item.offerId)
    if (offer) offer.stock += item.qty
  })
  order.status = 'cancelled'
  order.cancelReason = reason.trim()
  order.updatedAt = nowIso()
  order.timeline.push({
    at: order.updatedAt,
    status: 'cancelled',
    text: `商家拒绝：${reason.trim()}${order.payment ? '，支付款项按原路退回（模拟）' : ''}，库存已释放`,
    operator: merchant.brand,
  })
  writeDB(db)
  return order
}

export async function merchantShipOrder(
  id: string,
  input: { carrier: string; trackingNo: string; voucher: string },
): Promise<Order> {
  await latency()
  const { merchant } = requireMerchant()
  if (!input.carrier || !input.trackingNo.trim())
    throw new ApiError('VALIDATION_ERROR', '请填写物流公司与运单号')
  const db = readDB()
  const order = db.orders.find((o) => o.id === id && o.merchantId === merchant.id)
  if (!order) throw new ApiError('NOT_FOUND', '订单不存在或不属于当前商家')
  if (order.status !== 'pending_ship') throw new ApiError('INVALID_STATE', '只有待发货订单可以发货')
  order.status = 'shipped'
  order.ship = {
    carrier: input.carrier,
    trackingNo: input.trackingNo.trim(),
    voucher: input.voucher || '发货凭证',
    shippedAt: nowIso(),
  }
  order.updatedAt = nowIso()
  order.timeline.push({
    at: order.updatedAt,
    status: 'shipped',
    text: `商家已发货，${input.carrier} ${input.trackingNo.trim()}`,
    operator: merchant.brand,
  })
  writeDB(db)
  return order
}

export interface MerchantDashboard {
  onSale: number
  pendingReview: number
  pendingShip: number
  pendingPayment: number
  shipped: number
  offerActive: number
  offerPending: number
  revenue: number
  recentOrders: Order[]
}

export async function getMerchantDashboard(): Promise<MerchantDashboard> {
  await latency()
  const { merchant } = requireMerchant()
  const db = readDB()
  expireUnpaidOrders(db)
  applyOrderTimeouts(db)
  const spus = db.spus.filter((s) => s.merchantId === merchant.id)
  const orders = db.orders.filter((o) => o.merchantId === merchant.id)
  const offers = db.offers.filter((o) => o.merchantId === merchant.id)
  return {
    onSale: spus.filter((s) => s.status === 'on_sale').length,
    pendingReview: spus.filter((s) => s.status === 'pending').length,
    pendingShip: orders.filter((o) => o.status === 'pending_ship' || o.status === 'pending_confirm').length,
    pendingPayment: orders.filter((o) => o.status === 'pending_payment').length,
    shipped: orders.filter((o) => o.status === 'shipped').length,
    offerActive: offers.filter((o) => isOfferSellable(o)).length,
    offerPending: offers.filter((o) => o.status === 'pending').length,
    revenue: orders
      .filter((o) => o.payment && o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.amount, 0),
    recentOrders: orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4),
  }
}

/* ------------------------------------------------------------------ 平台管理端 */

const audit = (
  db: DB,
  actor: User,
  input: Pick<AuditLog, 'action' | 'targetType' | 'targetId' | 'targetLabel' | 'before' | 'after' | 'note'>,
) => {
  db.auditLogs.unshift({
    id: uid('log'),
    at: nowIso(),
    operatorId: actor.id,
    operatorName: actor.name,
    ...input,
  })
}

const requireNote = (note: string, action: string) => {
  if (!note.trim()) throw new ApiError('VALIDATION_ERROR', `驳回${action}时必须填写审核意见`)
}

export async function listAdminMerchants(): Promise<Merchant[]> {
  await latency()
  requireAdmin()
  const rank = { pending: 0, rejected: 1, approved: 2 }
  return readDB()
    .merchants.slice()
    .sort((a, b) => rank[a.status] - rank[b.status] || (b.submittedAt ?? '').localeCompare(a.submittedAt ?? ''))
}

export async function reviewMerchant(id: string, pass: boolean, note: string): Promise<Merchant> {
  await latency()
  const admin = requireAdmin()
  const db = readDB()
  const merchant = db.merchants.find((m) => m.id === id)
  if (!merchant) throw new ApiError('NOT_FOUND', '商家不存在')
  if (merchant.status !== 'pending') throw new ApiError('INVALID_STATE', '该商家没有待审核的资质')
  if (!pass) requireNote(note, '资质')
  const before = merchant.status
  const reviewer = `平台审核员 · ${admin.name.replace(/^平台审核员 · /, '')}`
  merchant.status = pass ? 'approved' : 'rejected'
  merchant.reviewedAt = nowIso()
  merchant.reviewNote = note.trim() || '（平台审核通过，未填写意见）'
  merchant.history.push({
    at: merchant.reviewedAt,
    action: pass ? 'approve' : 'reject',
    operator: reviewer,
    note: merchant.reviewNote,
  })
  audit(db, admin, {
    action: pass ? '通过商家资质' : '驳回商家资质',
    targetType: 'merchant',
    targetId: merchant.id,
    targetLabel: merchant.brand,
    before: before === 'pending' ? '待审核' : before,
    after: pass ? '已通过' : '已驳回',
    note: merchant.reviewNote,
  })
  writeDB(db)
  return merchant
}

export interface AdminProductRow {
  spu: Spu
  merchantName: string
}

export async function listAdminProducts(): Promise<AdminProductRow[]> {
  await latency()
  requireAdmin()
  const db = readDB()
  const rank: Record<Spu['status'], number> = {
    pending: 0,
    rejected: 1,
    approved: 2,
    draft: 3,
    on_sale: 4,
    off_sale: 5,
  }
  return db.spus
    .map((spu) => ({
      spu,
      merchantName: db.merchants.find((m) => m.id === spu.merchantId)?.brand ?? '未知商家',
    }))
    .sort((a, b) => rank[a.spu.status] - rank[b.spu.status] || b.spu.updatedAt.localeCompare(a.spu.updatedAt))
}

export interface AdminCatalogRow extends AdminProductRow {
  minPrice: number | null
  totalStock: number
  stockUnit: string
  editOfferId: string | null
  editPrice: number | null
  editStock: number
  editUnit: string
  offerCount: number
  activeOfferCount: number
}

export async function listAdminCatalog(): Promise<AdminCatalogRow[]> {
  await latency()
  requireAdmin()
  const db = readDB()
  return db.spus.map((spu) => {
    const offers = db.offers.filter((o) => o.spuId === spu.id)
    const active = offers.filter((o) => isOfferSellable(o))
    const editOffer = offers.find((o) => o.skuId === spu.skus?.[0]?.id) || offers[0]
    return {
      spu,
      merchantName: db.merchants.find((m) => m.id === spu.merchantId)?.brand ?? '未知商家',
      minPrice: active.length ? Math.min(...active.map((o) => o.price)) : null,
      totalStock: offers.reduce((sum, o) => sum + Math.max(0, o.stock), 0),
      stockUnit: [...new Set(offers.map((o) => o.unit === '个' ? '个' : '件'))].join('/') || '件',
      editOfferId: editOffer ? editOffer.id : null,
      editPrice: editOffer ? editOffer.price : null,
      editStock: editOffer ? editOffer.stock : 0,
      editUnit: editOffer && editOffer.unit === '个' ? '个' : '件',
      offerCount: offers.length,
      activeOfferCount: active.length,
    }
  })
}

export async function getAdminOfferBoard(spuId: string): Promise<SkuOfferBoardRow[]> {
  await latency()
  requireAdmin()
  const db = readDB()
  const spu = db.spus.find((s) => s.id === spuId)
  if (!spu) throw new ApiError('NOT_FOUND', '商品不存在')
  return spu.skus.map((sku) => ({
    sku,
    offers: db.offers
      .filter((o) => o.spuId === spuId && o.skuId === sku.id)
      .map((o) => ({
        id: o.id,
        merchantId: o.merchantId,
        merchantName: db.merchants.find((m) => m.id === o.merchantId)?.brand ?? '未知商家',
        price: o.price,
        stock: o.stock,
        unit: o.unit === '个' ? '个' : '件',
        status: o.status,
        sellable: isOfferSellable(o),
        validTo: o.validTo,
        isMine: false,
      }))
      .sort((a, b) => a.price - b.price),
  }))
}

export async function adminBulkSetOnSale(ids: string[], onSale: boolean): Promise<number> {
  await latency()
  requireAdmin()
  const db = readDB()
  let count = 0
  for (const spu of db.spus) {
    if (!ids.includes(spu.id)) continue
    if (onSale) {
      if (spu.status !== 'approved') continue
      const hasOffer = db.offers.some((o) => o.spuId === spu.id && isOfferSellable(o))
      if (!hasOffer) continue
      spu.status = 'on_sale'
    } else {
      if (spu.status !== 'on_sale') continue
      spu.status = 'off_sale'
    }
    spu.updatedAt = nowIso()
    count += 1
  }
  writeDB(db)
  return count
}

export async function adminBulkSetCategory(ids: string[], categoryId: string): Promise<number> {
  await latency()
  requireAdmin()
  const db = readDB()
  if (!db.categories.some((c) => c.id === categoryId)) throw new ApiError('NOT_FOUND', '分类不存在')
  let count = 0
  for (const spu of db.spus) {
    if (!ids.includes(spu.id)) continue
    spu.categoryId = categoryId
    spu.updatedAt = nowIso()
    count += 1
  }
  writeDB(db)
  return count
}

export async function adminSetRecycled(id: string, recycled: boolean): Promise<Spu> {
  await latency()
  requireAdmin()
  const db = readDB()
  const spu = db.spus.find((s) => s.id === id)
  if (!spu) throw new ApiError('NOT_FOUND', '商品不存在')
  spu.recycled = recycled
  if (recycled && spu.status === 'on_sale') spu.status = 'off_sale'
  spu.updatedAt = nowIso()
  writeDB(db)
  return spu
}

export interface AdminProductSkuInput {
  id?: string
  label: string
  spec: { power?: string; color?: string; colorTemp?: string; size?: string; material?: string }
  image?: string
}

export async function adminSaveProduct(input: {
  id?: string
  title: string
  categoryId: string
  merchantId: string
  subtitle?: string
  brand?: string
  space?: string
  style?: string
  images?: string[]
  miniImages?: string[]
  description?: string
  features?: string[]
  price?: number
  stock?: number
  unit?: '件' | '个'
  skus: AdminProductSkuInput[]
}): Promise<Spu> {
  await latency()
  requireAdmin()
  if (!input.title.trim()) throw new ApiError('VALIDATION_ERROR', '请填写商品名称')
  if (!input.categoryId) throw new ApiError('VALIDATION_ERROR', '请选择商品分类')
  if (!input.merchantId) throw new ApiError('VALIDATION_ERROR', '请选择商家')
  if (!input.skus.length) throw new ApiError('VALIDATION_ERROR', '至少添加一个规格')
  if (input.price !== undefined && !(Number(input.price) > 0)) throw new ApiError('VALIDATION_ERROR', '售价必须大于 0')
  if (input.stock !== undefined && (!Number.isInteger(input.stock) || input.stock < 0)) throw new ApiError('VALIDATION_ERROR', '库存必须是非负整数')
  const db = readDB()
  const merchant = db.merchants.find((m) => m.id === input.merchantId)
  if (!merchant) throw new ApiError('NOT_FOUND', '商家不存在')
  const at = nowIso()
  const normalizedSkus = input.skus.map((sku, index) => ({
    id: sku.id || uid('sku'),
    spuId: input.id || '',
    label: sku.label.trim() || ('规格 ' + (index + 1)),
    spec: {
      power: String(sku.spec?.power || '').trim(),
      color: String(sku.spec?.color || '').trim(),
      colorTemp: String(sku.spec?.colorTemp || '').trim(),
      size: String(sku.spec?.size || '').trim(),
      material: String(sku.spec?.material || '').trim(),
    },
    image: sku.image || '',
  }))
  const features = (input.features || []).map((x) => String(x).trim()).filter(Boolean)
  if (input.id) {
    const spu = db.spus.find((s) => s.id === input.id)
    if (!spu) throw new ApiError('NOT_FOUND', '商品不存在')
    spu.title = input.title.trim()
    spu.categoryId = input.categoryId
    spu.merchantId = input.merchantId
    spu.subtitle = input.subtitle || ''
    spu.brand = input.brand?.trim() || merchant.brand || '平台商品'
    spu.space = input.space || '客厅'
    spu.style = input.style || '现代简约'
    spu.description = input.description || ''
    spu.features = features
    if (input.images?.length) spu.images = input.images
    if (input.miniImages?.length) spu.miniImages = input.miniImages
    spu.skus = normalizedSkus.map((sku) => ({ ...sku, spuId: spu.id }))
    if (input.price !== undefined || input.stock !== undefined || input.unit !== undefined) {
      const editOffer = db.offers.find((o) => o.spuId === spu.id && o.skuId === spu.skus[0]?.id) || db.offers.find((o) => o.spuId === spu.id)
      if (editOffer) {
        if (input.price !== undefined) editOffer.price = Number(input.price)
        if (input.stock !== undefined) editOffer.stock = Number(input.stock)
        if (input.unit !== undefined) editOffer.unit = input.unit === '个' ? '个' : '件'
      } else {
        if (!(Number(input.price) > 0)) throw new ApiError('VALIDATION_ERROR', '请填写售价')
        if (!Number.isInteger(Number(input.stock)) || Number(input.stock) < 0) throw new ApiError('VALIDATION_ERROR', '请填写正确库存')
        db.offers.push({
          id: uid('offer'),
          spuId: spu.id,
          skuId: spu.skus[0].id,
          merchantId: spu.merchantId,
          price: Number(input.price),
          stock: Number(input.stock),
          unit: input.unit === '个' ? '个' : '件',
          validFrom: at.slice(0, 10),
          validTo: new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10),
          status: 'active',
          reviewNote: null,
          submittedAt: at,
          reviewedAt: at,
        })
      }
    }
    spu.updatedAt = at
    writeDB(db)
    return spu
  }
  const spuId = uid('spu')
  if (!(Number(input.price) > 0)) throw new ApiError('VALIDATION_ERROR', '请填写售价')
  if (!Number.isInteger(input.stock) || Number(input.stock) < 0) throw new ApiError('VALIDATION_ERROR', '请填写正确库存')
  const images = input.images?.length ? input.images : ['/img/pendant-globe.svg']
  const spu: Spu = {
    id: spuId,
    merchantId: input.merchantId,
    title: input.title.trim(),
    subtitle: input.subtitle || '',
    brand: input.brand?.trim() || merchant.brand || '平台商品',
    categoryId: input.categoryId,
    space: input.space || '客厅',
    style: input.style || '现代简约',
    images,
    miniImages: input.miniImages?.length ? input.miniImages : undefined,
    description: input.description || '',
    features,
    skus: normalizedSkus.map((sku) => ({ ...sku, spuId })),
    status: 'pending',
    reviewNote: null,
    createdAt: at,
    updatedAt: at,
    sales: 0,
    sort: 0,
    initialPrice: Number(input.price),
  }
  db.spus.push(spu)
  db.offers.push({
    id: uid('offer'),
    spuId,
    skuId: normalizedSkus[0].id,
    merchantId: input.merchantId,
    price: Number(input.price),
    stock: Number(input.stock),
    unit: input.unit === '个' ? '个' : '件',
    validFrom: at.slice(0, 10),
    validTo: new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10),
    status: 'active',
    reviewNote: null,
    submittedAt: at,
    reviewedAt: at,
  })
  writeDB(db)
  return spu
}

export async function saveCategory(input: { id?: string; name: string; en?: string; desc?: string }): Promise<Category> {
  await latency()
  requireAdmin()
  if (!input.name.trim()) throw new ApiError('VALIDATION_ERROR', '请填写分类名称')
  const db = readDB()
  let category: Category
  if (input.id) {
    const found = db.categories.find((c) => c.id === input.id)
    if (!found) throw new ApiError('NOT_FOUND', '分类不存在')
    found.name = input.name.trim()
    found.en = (input.en || found.en).trim()
    found.desc = (input.desc || found.desc).trim()
    category = found
  } else {
    category = {
      id: uid('cat'),
      name: input.name.trim(),
      en: (input.en || '').trim(),
      desc: (input.desc || '').trim(),
    }
    db.categories.push(category)
  }
  writeDB(db)
  return category
}

export async function removeCategory(id: string): Promise<void> {
  await latency()
  requireAdmin()
  const db = readDB()
  if (db.spus.some((s) => s.categoryId === id)) {
    throw new ApiError('INVALID_STATE', '该分类下还有商品，不能删除')
  }
  db.categories = db.categories.filter((c) => c.id !== id)
  writeDB(db)
}

export async function reviewProduct(id: string, pass: boolean, note: string): Promise<Spu> {
  await latency()
  const admin = requireAdmin()
  const db = readDB()
  const spu = db.spus.find((s) => s.id === id)
  if (!spu) throw new ApiError('NOT_FOUND', '商品不存在')
  if (spu.status !== 'pending') throw new ApiError('INVALID_STATE', '该商品没有待审核的提交')
  if (!pass) requireNote(note, '商品')
  const before = spu.status
  spu.status = pass ? 'approved' : 'rejected'
  spu.reviewNote = note.trim() || '（平台审核通过，未填写意见）'
  spu.updatedAt = nowIso()
  const merchantName = db.merchants.find((m) => m.id === spu.merchantId)?.brand ?? '未知商家'
  audit(db, admin, {
    action: pass ? '通过商品审核' : '驳回商品审核',
    targetType: 'product',
    targetId: spu.id,
    targetLabel: `${spu.title}（${merchantName}）`,
    before: before === 'pending' ? '待审核' : before,
    after: pass ? '已批准' : '已驳回',
    note: spu.reviewNote,
  })
  writeDB(db)
  return spu
}

export interface AdminOfferRow {
  offer: Offer
  spu: Spu
  skuLabel: string
  merchantName: string
}

export async function listAdminOffers(): Promise<AdminOfferRow[]> {
  await latency()
  requireAdmin()
  const db = readDB()
  const rank: Record<Offer['status'], number> = {
    pending: 0,
    rejected: 1,
    draft: 2,
    active: 3,
    expired: 4,
  }
  return db.offers
    .map((offer) => {
      const spu = db.spus.find((s) => s.id === offer.spuId)
      const sku = spu?.skus.find((s) => s.id === offer.skuId)
      return {
        offer,
        spu: spu!,
        skuLabel: sku?.label ?? '—',
        merchantName: db.merchants.find((m) => m.id === offer.merchantId)?.brand ?? '未知商家',
      }
    })
    .filter((row) => Boolean(row.spu))
    .sort((a, b) => rank[a.offer.status] - rank[b.offer.status] || b.offer.validTo.localeCompare(a.offer.validTo))
}

export async function reviewOffer(id: string, pass: boolean, note: string): Promise<Offer> {
  await latency()
  const admin = requireAdmin()
  const db = readDB()
  const offer = db.offers.find((o) => o.id === id)
  if (!offer) throw new ApiError('NOT_FOUND', '报价不存在')
  if (offer.status !== 'pending') throw new ApiError('INVALID_STATE', '该报价没有待审核的提交')
  if (!pass) requireNote(note, '报价')
  const spu = db.spus.find((s) => s.id === offer.spuId)!
  if (!['approved', 'on_sale'].includes(spu.status))
    throw new ApiError('INVALID_STATE', '商品尚未审核通过，不能审批其报价')
  const before = offer.status
  if (pass) {
    // BR-04：同一商家同一 SKU 只允许一条生效报价，新报价生效时旧报价原子失效
    db.offers
      .filter((o) => o.id !== offer.id && o.merchantId === offer.merchantId && o.skuId === offer.skuId && o.status === 'active')
      .forEach((o) => {
        o.status = 'expired'
      })
    offer.status = 'active'
    offer.reviewedAt = nowIso()
    offer.reviewNote = note.trim() || '（平台审核通过，未填写意见）'
  } else {
    offer.status = 'rejected'
    offer.reviewedAt = nowIso()
    offer.reviewNote = note.trim()
  }
  const merchantName = db.merchants.find((m) => m.id === offer.merchantId)?.brand ?? '未知商家'
  const sku = spu.skus.find((s) => s.id === offer.skuId)
  audit(db, admin, {
    action: pass ? '通过报价审核' : '驳回报价审核',
    targetType: 'offer',
    targetId: offer.id,
    targetLabel: `${spu.title} / ${sku?.label ?? ''}（${merchantName}）`,
    before: before === 'pending' ? '待审核' : before,
    after: pass ? '生效' : '已驳回',
    note: offer.reviewNote,
  })
  writeDB(db)
  return offer
}

export async function listAdminOrders(): Promise<Order[]> {
  await latency()
  requireAdmin()
  const db = readDB()
  expireUnpaidOrders(db)
  applyOrderTimeouts(db)
  const cloud = await readCloudOrders().catch(() => null)
  const orders = new Map(db.orders.map((order) => [order.id, order]))
  for (const order of cloud || []) if (order.stockManaged || !orders.has(order.id)) orders.set(order.id, order)
  return [...orders.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function adminCancelOrder(id: string, reason: string): Promise<Order> {
  await latency()
  const admin = requireAdmin()
  if (!reason.trim()) throw new ApiError('VALIDATION_ERROR', '请填写平台介入原因')
  const db = readDB()
  expireUnpaidOrders(db)
  applyOrderTimeouts(db)
  const order = db.orders.find((o) => o.id === id)
  if (order?.stockManaged || /^ord-[a-f0-9]{32}$/.test(id)) {
    return submitCloudOrder(`/${encodeURIComponent(id)}/cancel`, { reason })
  }
  if (!order) throw new ApiError('NOT_FOUND', '订单不存在')
  if (!['pending_payment', 'pending_confirm', 'pending_ship'].includes(order.status))
    throw new ApiError('INVALID_STATE', '当前订单状态不支持平台取消')
  order.items.forEach((item) => {
    const offer = db.offers.find((o) => o.id === item.offerId)
    if (offer) offer.stock += item.qty
  })
  const before = order.status
  order.status = 'cancelled'
  order.cancelReason = `平台介入：${reason.trim()}`
  order.payDeadline = null
  order.updatedAt = nowIso()
  order.timeline.push({
    at: order.updatedAt,
    status: 'cancelled',
    text: `平台介入取消：${reason.trim()}${order.payment ? '，支付款项按原路退回（模拟）' : ''}，库存已释放`,
    operator: admin.name,
  })
  audit(db, admin, {
    action: '平台取消订单',
    targetType: 'order',
    targetId: order.id,
    targetLabel: `${order.no}（${order.merchantName}）`,
    before,
    after: '已取消',
    note: reason.trim(),
  })
  writeDB(db)
  return order
}

export interface AdminStats {
  pendingMerchants: number
  pendingProducts: number
  pendingOffers: number
  totalOrders: number
  pendingExceptions: number
  gmv: number
  customers: number
  merchants: number
  merchantsPending: number
  ordersByStatus: Record<string, number>
  recentLogs: AuditLog[]
}

export async function getAdminStats(): Promise<AdminStats> {
  await latency()
  requireAdmin()
  const db = readDB()
  expireUnpaidOrders(db)
  applyOrderTimeouts(db)
  const validOrders = db.orders.filter((o) => o.status !== 'cancelled')
  const ordersByStatus: Record<string, number> = {}
  db.orders.forEach((o) => {
    ordersByStatus[o.status] = (ordersByStatus[o.status] ?? 0) + 1
  })
  return {
    pendingMerchants: db.merchants.filter((m) => m.status === 'pending').length,
    pendingProducts: db.spus.filter((s) => s.status === 'pending').length,
    pendingOffers: db.offers.filter((o) => o.status === 'pending').length,
    totalOrders: db.orders.length,
    pendingExceptions: db.orders.filter((o) =>
      ['pending_payment', 'pending_confirm', 'pending_ship'].includes(o.status),
    ).length,
    gmv: validOrders.reduce((sum, o) => sum + o.amount, 0),
    customers: db.users.filter((u) => u.role === 'customer').length,
    merchants: db.merchants.length,
    merchantsPending: db.merchants.filter((m) => m.status === 'pending').length,
    ordersByStatus,
    recentLogs: db.auditLogs.slice(0, 6),
  }
}

export async function seedAuditSamples(): Promise<AuditLog[]> {
  await latency()
  const admin = requireAdmin()
  const db = readDB()
  const now = Date.now()
  const at = (hoursAgo: number) => new Date(now - hoursAgo * 60 * 60 * 1000).toISOString()
  const samples: AuditLog[] = [
    {
      id: 'sample-audit-1',
      at: at(1),
      operatorId: admin.id,
      operatorName: admin.name,
      action: '通过商家资质',
      targetType: 'merchant',
      targetId: 'm-01',
      targetLabel: '灯语家居',
      before: '待审核',
      after: '已通过',
      note: '示例记录：资料齐全，主体与营业执照一致。',
    },
    {
      id: 'sample-audit-2',
      at: at(3),
      operatorId: admin.id,
      operatorName: admin.name,
      action: '商品审核通过',
      targetType: 'product',
      targetId: 'spu-01',
      targetLabel: '蘑菇台灯 · 奶油黄',
      before: '待审核',
      after: '已通过',
      note: '示例记录：图文与参数符合上架要求。',
    },
    {
      id: 'sample-audit-3',
      at: at(6),
      operatorId: admin.id,
      operatorName: admin.name,
      action: '报价审核通过',
      targetType: 'offer',
      targetId: 'offer-01',
      targetLabel: '极简锥形吊灯 · 哑光黑',
      before: '待审核',
      after: '生效中',
      note: '示例记录：报价低于初始价，允许生效。',
    },
    {
      id: 'sample-audit-4',
      at: at(12),
      operatorId: admin.id,
      operatorName: admin.name,
      action: '管理端创建订单',
      targetType: 'order',
      targetId: 'ord-01',
      targetLabel: 'LM202611280007',
      before: '无',
      after: '待确认',
      note: '示例记录：平台代客下单，采购记录已生成。',
    },
    {
      id: 'sample-audit-5',
      at: at(24),
      operatorId: admin.id,
      operatorName: admin.name,
      action: '调整管理权限',
      targetType: 'user',
      targetId: 'u-adm-2',
      targetLabel: '测试管理员（13755556666）',
      before: '全部模块',
      after: '商品、订单、报价',
      note: '示例记录：按岗位收窄可操作模块。',
    },
    {
      id: 'sample-audit-6',
      at: at(36),
      operatorId: admin.id,
      operatorName: admin.name,
      action: '回复商品评论',
      targetType: 'review',
      targetId: 'rev-01',
      targetLabel: '双头壁灯 · 阅读壁灯',
      before: '未回复',
      after: '已回复',
      note: '示例记录：已向顾客说明安装预留暗盒。',
    },
    {
      id: 'sample-audit-7',
      at: at(48),
      operatorId: admin.id,
      operatorName: admin.name,
      action: '更新平台设置',
      targetType: 'settings',
      targetId: 'settings-platform',
      targetLabel: '客户端轮播图 / 客服二维码',
      before: '旧配置',
      after: '新配置',
      note: '示例记录：轮播图与客服二维码已更新。',
    },
  ]
  const existing = new Set(db.auditLogs.map((log) => log.id))
  const missing = samples.filter((sample) => !existing.has(sample.id) && !db.auditLogs.some((log) => log.note === sample.note))
  if (missing.length) {
    db.auditLogs = missing.concat(db.auditLogs)
    writeDB(db)
  }
  return db.auditLogs.slice().sort((a, b) => b.at.localeCompare(a.at))
}

export async function listAuditLogs(): Promise<AuditLog[]> {
  await latency()
  requireAdmin()
  return readDB().auditLogs.slice().sort((a, b) => b.at.localeCompare(a.at))
}

export async function listAdminUsers(): Promise<User[]> {
  await latency()
  requireAdmin()
  const order: Record<User['role'], number> = { admin: 0, merchant: 1, customer: 2 }
  return readDB()
    .users.slice()
    .filter((u) => !u.deleted)
    .sort((a, b) => order[a.role] - order[b.role] || a.phone.localeCompare(b.phone))
}

export async function setUserStatus(id: string, status: 'active' | 'disabled', note: string): Promise<User> {
  await latency()
  const admin = requireAdmin()
  const db = readDB()
  const user = db.users.find((u) => u.id === id)
  if (!user) throw new ApiError('NOT_FOUND', '用户不存在')
  if (user.role === 'admin') throw new ApiError('PERMISSION_DENIED', '不能禁用平台管理员账号')
  const before = user.status ?? 'active'
  user.status = status
  audit(db, admin, {
    action: status === 'disabled' ? '禁用账号' : '恢复账号',
    targetType: 'user',
    targetId: user.id,
    targetLabel: `${user.name}（${user.phone}）`,
    before: before === 'active' ? '正常' : '已禁用',
    after: status === 'active' ? '正常' : '已禁用',
    note: note.trim() || '（未填写原因）',
  })
  writeDB(db)
  return user
}

async function removeCloudDocs(collection: string, ids: string[]): Promise<void> {
  if (!ids.length) return
  const res = await fetch('/api/sync/push', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ collection, deletedIds: ids }),
  })
  const body = await res.json().catch(() => null)
  if (!res.ok || (body && body.code && body.code !== 200)) throw new Error('云端账号删除失败，请稍后重试')
}

export async function deleteUserAccount(id: string): Promise<void> {
  await latency()
  const admin = requireAdmin()
  const db = readDB()
  const user = db.users.find((u) => u.id === id)
  if (!user) throw new ApiError('NOT_FOUND', '用户不存在')
  if (user.id === admin.id) throw new ApiError('INVALID_STATE', '不能删除当前登录账号')
  if (user.role === 'admin') throw new ApiError('INVALID_STATE', '管理员账号请使用管理员删除操作')
  const phoneCustomerId = `phone-${user.phone}`
  const orderIds = db.orders
    .filter((o) => o.customerId === user.id || o.customerId === phoneCustomerId)
    .map((o) => o.id)
  const addressIds = db.addresses.filter((a) => a.customerId === user.id).map((a) => a.id)
  const reviewIds = db.reviews
    .filter((r) => r.customerId === user.id || orderIds.indexOf(r.orderId) >= 0)
    .map((r) => r.id)
  audit(db, admin, {
    action: '硬删除账号',
    targetType: 'user',
    targetId: user.id,
    targetLabel: `${user.name}（${user.phone}）`,
    before: '正常',
    after: `已物理删除，订单 ${orderIds.length}、评价 ${reviewIds.length}、地址 ${addressIds.length}`,
    note: '',
  })
  db.users = db.users.filter((u) => u.id !== user.id)
  if (orderIds.length) db.orders = db.orders.filter((o) => orderIds.indexOf(o.id) < 0)
  if (reviewIds.length) db.reviews = db.reviews.filter((r) => reviewIds.indexOf(r.id) < 0)
  if (addressIds.length) db.addresses = db.addresses.filter((a) => addressIds.indexOf(a.id) < 0)
  writeDB(db)
  await Promise.all([
    removeCloudDocs('users', [user.id]),
    removeCloudDocs('orders', orderIds),
    removeCloudDocs('reviews', reviewIds),
    removeCloudDocs('addresses', addressIds),
  ])
}

export interface AdminReviewRow {
  review: Review
  spuTitle: string
  merchantName: string
}

export async function listAdminReviews(): Promise<AdminReviewRow[]> {
  await latency()
  requireAdmin()
  const res = await request<{ code: number; data: AdminReviewRow[] }>('/admin/reviews')
  return Array.isArray(res.data) ? res.data : []
}

export async function replyReview(id: string, reply: string): Promise<Review> {
  await latency()
  const admin = requireAdmin()
  if (!reply.trim()) throw new ApiError('VALIDATION_ERROR', '请填写回复内容')
  const res = await request<{ code: number; data: { review: Review } }>(`/admin/reviews/${encodeURIComponent(id)}/reply`, {
    method: 'POST',
    body: JSON.stringify({ reply: reply.trim() }),
  })
  const review = res.data.review
  const db = readDB()
  const local = db.reviews.find((r) => r.id === id)
  audit(db, admin, {
    action: '回复商品评论',
    targetType: 'review',
    targetId: id,
    targetLabel: local ? `${local.customerName} · ${local.content.slice(0, 18)}` : `云端评价 ${id}`,
    before: local?.reply ? '已回复' : '未回复',
    after: '已回复',
    note: reply.trim().slice(0, 80),
  })
  writeDB(db)
  return review
}

export async function setReviewVisibility(
  id: string,
  status: 'visible' | 'hidden',
  note: string,
): Promise<Review> {
  await latency()
  const admin = requireAdmin()
  const res = await request<{ code: number; data: { review: Review } }>(
    `/admin/reviews/${encodeURIComponent(id)}/visibility`,
    { method: 'POST', body: JSON.stringify({ status }) },
  )
  const updated = res.data.review
  const db = readDB()
  const review = db.reviews.find((r) => r.id === id)
  if (!review) throw new ApiError('NOT_FOUND', '评价不存在')
  const before = review.status
  review.status = updated.status || status
  audit(db, admin, {
    action: status === 'hidden' ? '隐藏违规评价' : '恢复评价展示',
    targetType: 'review',
    targetId: review.id,
    targetLabel: `${review.customerName} · ${review.content.slice(0, 18)}`,
    before: before === 'visible' ? '展示中' : '已隐藏',
    after: status === 'visible' ? '展示中' : '已隐藏',
    note: note.trim() || '（未填写原因）',
  })
  writeDB(db)
  return Object.assign({}, review, updated)
}

export interface CustomerRow {
  user: User
  orderCount: number
  addressCount: number
  addresses: Address[]
  defaultAddress?: Address
}

export interface CustomerOrderLookup {
  order: Order
  customer: User
  row: CustomerRow
}

export async function findCustomerByOrderNo(orderNo: string): Promise<CustomerOrderLookup> {
  await latency()
  requireAdmin()
  const key = orderNo.trim()
  if (!key) throw new ApiError('VALIDATION_ERROR', '请输入订单号')
  const db = readDB()
  expireUnpaidOrders(db)
  applyOrderTimeouts(db)
  const order = db.orders.find((o) => String(o.no || '').toLowerCase() === key.toLowerCase())
  if (!order) throw new ApiError('NOT_FOUND', '未找到该订单号')
  const customer = db.users.find(
    (u) => u.id === order.customerId || (u.role === 'customer' && u.phone && u.phone === order.customerPhone),
  )
  if (!customer) throw new ApiError('NOT_FOUND', '该订单未关联客户账号')
  const addresses = db.addresses
    .filter((a) => a.customerId === customer.id || a.customerId === `phone-${customer.phone}`)
    .sort((a, b) => Number(Boolean(b.isDefault)) - Number(Boolean(a.isDefault)))
  const row: CustomerRow = {
    user: customer,
    orderCount: db.orders.filter((o) => o.customerId === customer.id || o.customerId === `phone-${customer.phone}`).length,
    addressCount: addresses.length,
    addresses,
    defaultAddress: addresses[0],
  }
  return { order, customer, row }
}

export async function listCustomers(): Promise<CustomerRow[]> {
  await latency()
  requireAdmin()
  const db = readDB()
  return db.users
    .filter((u) => u.role === 'customer' && !u.deleted)
    .map((user) => {
      const addresses = db.addresses
        .filter((a) => a.customerId === user.id || a.customerId === `phone-${user.phone}`)
        .sort((a, b) => Number(Boolean(b.isDefault)) - Number(Boolean(a.isDefault)))
      return {
        user,
        orderCount: db.orders.filter((o) => o.customerId === user.id || o.customerId === `phone-${user.phone}`).length,
        addressCount: addresses.length,
        addresses,
        defaultAddress: addresses[0],
      }
    })
}

export async function setCustomerDisabled(id: string, disabled: boolean): Promise<User> {
  await latency()
  const admin = requireAdmin()
  const db = readDB()
  const user = db.users.find((u) => u.id === id && u.role === 'customer')
  if (!user) throw new ApiError('NOT_FOUND', '客户不存在')
  const before = user.status
  user.status = disabled ? 'disabled' : 'active'
  audit(db, admin, {
    action: disabled ? '禁用客户' : '恢复客户',
    targetType: 'user',
    targetId: user.id,
    targetLabel: `${user.name}（${user.phone}）`,
    before: before || 'active',
    after: user.status,
    note: '',
  })
  writeDB(db)
  return user
}

export const PLATFORM_MODULES = [
  { key: 'merchants', label: '商家资质' },
  { key: 'catalog', label: '商品管理' },
  { key: 'categories', label: '商品分类' },
  { key: 'specs', label: '商品规格' },
  { key: 'products', label: '商品审核' },
  { key: 'offers', label: '报价审核' },
  { key: 'sku-review', label: 'SKU审核' },
  { key: 'quotes', label: '报价提醒' },
  { key: 'orders', label: '订单管理' },
  { key: 'procurement', label: '采购管理' },
  { key: 'reviews', label: '商品评论' },
  { key: 'customers', label: '客户管理' },
  { key: 'users', label: '用户权限' },
  { key: 'settings', label: '轮播/二维码' },
  { key: 'audit', label: '审计日志' },
]

export async function listAdminAccounts(): Promise<User[]> {
  await latency()
  requireAdmin()
  return readDB().users.filter((u) => u.role === 'admin' && !u.deleted)
}

export async function createAdminAccount(input: {
  username: string
  phone: string
  name: string
  title: string
  password: string
  permissions: string[]
}): Promise<User> {
  await latency()
  const me = requireAdmin()
  if (!/^1[3-9]\d{9}$/.test(input.phone)) throw new ApiError('VALIDATION_ERROR', '手机号格式不正确')
  if (!input.username.trim() || !input.name.trim()) throw new ApiError('VALIDATION_ERROR', '请填写账号名和姓名')
  if (input.password.length < 8) throw new ApiError('VALIDATION_ERROR', '密码至少 8 位')
  if (!input.permissions.length) throw new ApiError('VALIDATION_ERROR', '至少选择一个权限模块')
  const db = readDB()
  const phoneOwner = db.users.find((u) => u.phone === input.phone)
  if (phoneOwner && !phoneOwner.deleted) throw new ApiError('INVALID_STATE', '手机号已被使用')
  if (phoneOwner && phoneOwner.deleted) {
    db.users = db.users.filter((u) => u.id !== phoneOwner.id)
    await fetch('/api/sync/push', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ collection: 'users', deletedIds: [phoneOwner.id] }),
    }).catch(() => {})
  }
  if (db.users.some((u) => u.username === input.username.trim())) throw new ApiError('INVALID_STATE', '账号名已存在')
  const user: User = {
    id: uid('u-adm'),
    name: input.name.trim(),
    username: input.username.trim(),
    phone: input.phone,
    role: 'admin',
    title: input.title.trim() || '管理员',
    password: input.password,
    permissions: input.permissions,
    status: 'active',
  }
  db.users.push(user)
  audit(db, me, {
    action: '新建管理账号',
    targetType: 'user',
    targetId: user.id,
    targetLabel: `${user.name} · ${user.username}`,
    before: '—',
    after: '已创建',
    note: `权限 ${input.permissions.length} 个模块`,
  })
  writeDB(db)
  await fetch('/api/sync/push', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ collection: 'users', changes: [{ id: user.id, base: null, doc: user }] }),
  }).catch(() => {})
  return user
}

export async function changeOwnPassword(oldPassword: string, newPassword: string): Promise<User> {
  await latency()
  const me = requireAdmin()
  if ((me.password || demoPasswords[me.phone]) !== oldPassword) {
    throw new ApiError('INVALID_CREDENTIALS', '原密码不正确')
  }
  if (newPassword.length < 8) throw new ApiError('VALIDATION_ERROR', '新密码至少 8 位')
  if (newPassword === oldPassword) throw new ApiError('VALIDATION_ERROR', '新密码不能与原密码相同')
  const db = readDB()
  const user = db.users.find((u) => u.id === me.id && u.role === 'admin')
  if (!user) throw new ApiError('NOT_FOUND', '管理账号不存在')
  user.password = newPassword
  audit(db, me, {
    action: '修改登录密码',
    targetType: 'user',
    targetId: user.id,
    targetLabel: `${user.name}（${user.phone}）`,
    before: '原密码',
    after: '已更新',
    note: '管理员自行修改密码',
  })
  writeDB(db)
  return user
}

export async function saveAdminPermissions(id: string, permissions: string[], title?: string): Promise<User> {
  await latency()
  const me = requireAdmin()
  if (!permissions.length) throw new ApiError('VALIDATION_ERROR', '至少选择一个权限模块')
  if (id === me.id && !permissions.includes('users')) throw new ApiError('INVALID_STATE', '不能移除自己的权限管理权限')
  const db = readDB()
  const user = db.users.find((u) => u.id === id && u.role === 'admin')
  if (!user) throw new ApiError('NOT_FOUND', '管理账号不存在')
  const before = (user.permissions || []).slice()
  user.permissions = permissions
  if (title !== undefined) user.title = title
  audit(db, me, {
    action: '调整管理权限',
    targetType: 'user',
    targetId: user.id,
    targetLabel: `${user.name}（${user.phone}）`,
    before: before.join(',') || '全部',
    after: permissions.join(','),
    note: title !== undefined ? `职务：${title}` : '',
  })
  writeDB(db)
  await fetch('/api/sync/push', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ collection: 'users', changes: [{ id: user.id, base: null, doc: user }] }),
  }).catch(() => {})
  return user
}

export async function removeAdminAccount(id: string): Promise<void> {
  await latency()
  const me = requireAdmin()
  if (me.id === id) throw new ApiError('INVALID_STATE', '不能删除当前登录账号')
  const db = readDB()
  const user = db.users.find((u) => u.id === id && u.role === 'admin')
  if (!user) throw new ApiError('NOT_FOUND', '管理账号不存在')
  audit(db, me, {
    action: '硬删除管理账号',
    targetType: 'user',
    targetId: user.id,
    targetLabel: `${user.name}（${user.phone}）`,
    before: '启用',
    after: '已物理删除',
    note: '',
  })
  db.users = db.users.filter((u) => u.id !== id)
  writeDB(db)
  await removeCloudDocs('users', [id])
}

export interface BannerItem {
  id: string
  image: string
  link: string
  cloudImage?: string
}

export interface QrCodeItem {
  id: string
  image: string
  name: string
  wechatId?: string
  cloudImage?: string
}

export interface PlatformSettings {
  customerBanners: BannerItem[]
  merchantBanners: BannerItem[]
  qrCodes: QrCodeItem[]
  serviceWechatId?: string
  profitRate: number
}

const SETTINGS_KEY = 'lumina.platform.settings.v1'

export function getPlatformSettings(): PlatformSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (raw) return JSON.parse(raw) as PlatformSettings
  } catch {
    /* ignore */
  }
  return { customerBanners: [], merchantBanners: [], qrCodes: [], serviceWechatId: '', profitRate: 1.2 }
}

export async function savePlatformSettings(settings: PlatformSettings): Promise<PlatformSettings> {
  await latency()
  const admin = requireAdmin()
  if (settings.customerBanners.length > 6 || settings.merchantBanners.length > 6) {
    throw new ApiError('VALIDATION_ERROR', '轮播图最多 6 张')
  }
  if (settings.qrCodes.length > 6) {
    throw new ApiError('VALIDATION_ERROR', '客服二维码需要 1 到 6 个')
  }
  if (settings.qrCodes.some((q) => !q.image.trim() || !q.name.trim())) {
    throw new ApiError('VALIDATION_ERROR', '二维码和客服名称必须同时填写')
  }
  if (!(settings.profitRate > 0)) throw new ApiError('VALIDATION_ERROR', '利润率必须大于 0')
  const db = readDB()
  audit(db, admin, {
    action: '更新平台设置',
    targetType: 'settings',
    targetId: 'platform',
    targetLabel: '轮播图/客服二维码/利润率',
    before: '旧设置',
    after: `利润率 ${settings.profitRate}，轮播图 ${settings.customerBanners.length} 张，二维码 ${settings.qrCodes.length} 个`,
    note: '',
  })
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  void fetch('/api/sync/push', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      collection: 'settings',
      changes: [{ id: 'platform', base: null, doc: settings }],
    }),
  }).catch(() => {})
  return settings
}

export interface QuoteAlertRow {
  offer: Offer
  skuLabel: string
  spu: Spu
  merchantName: string
  initialPrice: number | null
}

export async function listQuoteAlerts(): Promise<QuoteAlertRow[]> {
  await latency()
  requireAdmin()
  const db = readDB()
  return db.offers
    .filter((o) => o.status === 'pending' || o.status === 'active')
    .map((offer) => {
      const spu = db.spus.find((s) => s.id === offer.spuId)
      const sku = spu?.skus.find((s) => s.id === offer.skuId)
      return {
        offer,
        skuLabel: sku?.label || '—',
        spu: spu!,
        merchantName: db.merchants.find((m) => m.id === offer.merchantId)?.brand || '未知商家',
        initialPrice: spu?.initialPrice ?? null,
      }
    })
    .filter((row) => Boolean(row.spu))
    .sort((a, b) => b.offer.submittedAt?.localeCompare(a.offer.submittedAt || '') || 0)
}

export interface AdminOrderInput {
  requestId: string
  merchantId: string
  spuId: string
  skuId: string
  offerId: string
  qty: number
  price: number
  customerId: string
  customerAddressId: string
  customerAddress: string
  serviceName: string
  shippingStatus?: 'unshipped' | 'shipped'
  trackingNo?: string
  shippingVoucher?: string
  procurementStatus?: 'unpurchased' | 'purchased'
  note?: string
}

export async function adminCreateOrder(input: AdminOrderInput): Promise<Order> {
  requireAdmin()
  return submitCloudOrder('', input)
}

export async function listAdminOrderOffers(): Promise<Offer[]> {
  requireAdmin()
  const offers = await readCloudOffers().catch(() => readDB().offers)
  return offers.filter((offer) => isOfferSellable(offer))
}

export interface ProcurementRow {
  order: Order
  merchant: Merchant | null
  addressCount: number
}

export async function listProcurements(): Promise<ProcurementRow[]> {
  const orders = await listAdminOrders()
  const db = readDB()
  return orders
    .filter((o) => o.source === 'admin' && o.status !== 'cancelled')
    .map((order) => ({
      order,
      merchant: db.merchants.find((m) => m.id === order.merchantId) || null,
      addressCount: db.addresses.filter((a) => a.customerId === order.customerId).length,
    }))
    .sort((a, b) => b.order.createdAt.localeCompare(a.order.createdAt))
}

export async function markProcurementPurchased(id: string, receipt: string): Promise<Order> {
  await latency()
  const admin = requireAdmin()
  if (!receipt.trim()) throw new ApiError('VALIDATION_ERROR', '请填写收据单地址')
  const db = readDB()
  const order = db.orders.find((o) => o.id === id)
  if (order?.stockManaged || /^ord-[a-f0-9]{32}$/.test(id)) {
    return submitCloudOrder(`/${encodeURIComponent(id)}/procurement`, { receipt })
  }
  if (!order) throw new ApiError('NOT_FOUND', '订单不存在')
  order.procurementStatus = 'purchased'
  order.procurementReceipt = receipt.trim()
  order.updatedAt = nowIso()
  audit(db, admin, {
    action: '采购到货',
    targetType: 'order',
    targetId: order.id,
    targetLabel: order.no,
    before: '待采购',
    after: '已采购',
    note: receipt.trim(),
  })
  writeDB(db)
  return order
}

export async function blacklistMerchant(id: string, blacklisted: boolean): Promise<Merchant> {
  await latency()
  const admin = requireAdmin()
  const db = readDB()
  const merchant = db.merchants.find((m) => m.id === id)
  if (!merchant) throw new ApiError('NOT_FOUND', '商家不存在')
  merchant.blacklisted = blacklisted
  merchant.deletedAt = blacklisted ? nowIso() : null
  if (blacklisted) {
    merchant.status = 'rejected'
    for (const offer of db.offers.filter((o) => o.merchantId === id)) offer.status = 'expired'
    for (const user of db.users.filter((u) => u.merchantId === id)) user.status = 'disabled'
  }
  audit(db, admin, {
    action: blacklisted ? '拉黑商家' : '解除商家拉黑',
    targetType: 'merchant',
    targetId: merchant.id,
    targetLabel: merchant.brand,
    before: blacklisted ? '正常' : '已拉黑',
    after: blacklisted ? '已拉黑' : '正常',
    note: '',
  })
  writeDB(db)
  return merchant
}

/* ------------------------------------------------------------------ 演示数据 */

export function resetDemoData() {
  resetDB()
}

export { productCardView, sellableSkus }
