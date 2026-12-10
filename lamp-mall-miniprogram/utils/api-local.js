const dbm = require('./db')
const fmt = require('./format')
const features = require('../data/image-features')

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms || 120))
const nowIso = () => new Date().toISOString()
const PAYMENT_TTL = 15 * 60 * 1000
const DEMO_PASSWORDS = {
  '13800000001': '123456',
  '13800000002': '123456',
}

const clone = dbm.clone

function imageName(src) {
  if (!src) return ''
  return src.replace(/^.*\//, '').replace(/\.(svg|jpg|png)$/, '')
}

function currentUser() {
  const id = dbm.getSession()
  if (!id) return null
  const user = dbm.readDB().users.find((u) => u.id === id)
  return user && user.role === 'customer' ? user : null
}

function requireCustomer() {
  const user = currentUser()
  if (!user) {
    const err = new Error('请先登录后再继续操作')
    err.code = 'AUTH_REQUIRED'
    throw err
  }
  return user
}

function isOfferSellable(offer) {
  if (!offer || offer.status !== 'active' || offer.stock <= 0) return false
  const now = Date.now()
  const from = new Date(offer.validFrom).getTime()
  const to = new Date(offer.validTo).getTime()
  return (!from || from <= now) && (!to || to > now)
}

function sellableSkus(spu, database) {
  if (spu.status !== 'on_sale') return []
  const merchant = database.merchants.find((m) => m.id === spu.merchantId)
  if (!merchant || merchant.status !== 'approved') return []
  return spu.skus
    .map((sku) => {
      const offers = database.offers
        .filter((o) => o.spuId === spu.id && o.skuId === sku.id && isOfferSellable(o))
        .filter((o) => {
          const m = database.merchants.find((x) => x.id === o.merchantId)
          return m && m.status === 'approved'
        })
        .sort((a, b) => a.price - b.price)
        .map((o) => ({
          offerId: o.id,
          merchantId: o.merchantId,
          merchantName: (database.merchants.find((m) => m.id === o.merchantId) || {}).brand || '未知商家',
          price: o.price,
          stock: o.stock,
          validTo: o.validTo,
        }))
      if (!offers.length) return null
      return {
        sku,
        offers,
        minPrice: Math.min.apply(null, offers.map((o) => o.price)),
        maxPrice: Math.max.apply(null, offers.map((o) => o.price)),
        totalStock: offers.reduce((sum, o) => sum + o.stock, 0),
      }
    })
    .filter(Boolean)
}

function productCard(spu, database) {
  const skus = sellableSkus(spu, database)
  if (!skus.length) return null
  const merchantIds = []
  skus.forEach((s) =>
    s.offers.forEach((o) => {
      if (merchantIds.indexOf(o.merchantId) < 0) merchantIds.push(o.merchantId)
    }),
  )
  return {
    id: spu.id,
    title: spu.title,
    subtitle: spu.subtitle,
    brand: spu.brand,
    image: fmt.image(spu.images[0]),
    space: spu.space,
    style: spu.style,
    categoryId: spu.categoryId,
    minPrice: Math.min.apply(null, skus.map((s) => s.minPrice)),
    maxPrice: Math.max.apply(null, skus.map((s) => s.maxPrice)),
    minPriceText: fmt.money(Math.min.apply(null, skus.map((s) => s.minPrice))),
    maxPriceText: fmt.money(Math.max.apply(null, skus.map((s) => s.maxPrice))),
    skuCount: skus.length,
    merchantCount: merchantIds.length,
    sales: spu.sales,
    colorTemps: skus.map((s) => s.sku.spec.colorTemp).filter((v, i, arr) => arr.indexOf(v) === i),
    powers: skus.map((s) => s.sku.spec.power).filter((v, i, arr) => arr.indexOf(v) === i),
  }
}

async function login(phone, password) {
  await delay(120)
  const user = dbm.readDB().users.find((u) => u.phone === phone && u.role === 'customer')
  if (!user || DEMO_PASSWORDS[phone] !== password) throw new Error('手机号或密码不正确')
  if (user.status === 'disabled') throw new Error('账号已被平台禁用')
  dbm.setSession(user.id)
  return user
}

async function register(phone, password, code) {
  await delay(120)
  if (code !== '123456') throw new Error('验证码不正确（演示验证码 123456）')
  if (!/^1[3-9]\d{9}$/.test(phone)) throw new Error('手机号格式不正确')
  if (password.length < 6) throw new Error('密码至少 6 位')
  const database = dbm.readDB()
  if (database.users.some((u) => u.phone === phone)) throw new Error('该手机号已注册')
  const user = { id: 'phone-' + phone, name: '用户' + phone.slice(-4), phone, role: 'customer' }
  database.users.push(user)
  dbm.writeDB(database)
  dbm.setSession(user.id)
  return user
}

async function resetPassword(phone, password, code) {
  await delay(120)
  if (code !== '123456') throw new Error('验证码不正确（演示验证码 123456）')
  const database = dbm.readDB()
  const user = database.users.find((u) => u.phone === phone && u.role === 'customer')
  if (!user) throw new Error('该手机号尚未注册')
  user.password = password
  dbm.writeDB(database)
  return { ok: true }
}

async function updateProfile(username) {
  const user = currentUser()
  if (!user) throw new Error('请先登录')
  user.username = username
  dbm.writeDB(Object.assign({}, dbm.readDB(), { users: dbm.readDB().users.map((u) => (u.id === user.id ? user : u)) }))
  return user
}

async function logout() {
  await delay(80)
  dbm.clearSession()
}

async function getSettings() {
  return null
}

async function getCategories() {
  await delay(60)
  return dbm.readDB().categories
}

async function search(query) {
  await delay(160)
  const q = query || {}
  const database = dbm.readDB()
  let items = database.spus.map((s) => productCard(s, database)).filter(Boolean)
  const kw = (q.keyword || '').trim()
  if (kw) {
    items = items.filter(
      (p) =>
        p.title.indexOf(kw) >= 0 ||
        p.subtitle.indexOf(kw) >= 0 ||
        p.brand.indexOf(kw) >= 0 ||
        p.style.indexOf(kw) >= 0 ||
        p.space.indexOf(kw) >= 0,
    )
  }
  if (q.categoryId) items = items.filter((p) => p.categoryId === q.categoryId)
  if (q.space) items = items.filter((p) => p.space === q.space)
  if (q.style) items = items.filter((p) => p.style === q.style)
  if (q.colorTemp) items = items.filter((p) => p.colorTemps.indexOf(q.colorTemp) >= 0)
  if (q.power) items = items.filter((p) => p.powers.indexOf(q.power) >= 0)

  const sort = q.sort || 'recommend'
  items.sort((a, b) => {
    if (sort === 'sales') return b.sales - a.sales
    if (sort === 'priceAsc') return a.minPrice - b.minPrice
    if (sort === 'priceDesc') return b.minPrice - a.minPrice
    return b.sales * 0.6 + b.merchantCount * 40 - (a.sales * 0.6 + a.merchantCount * 40)
  })
  return items
}

function avgRating(database, spuId) {
  const list = database.reviews.filter((r) => r.spuId === spuId && r.status === 'visible')
  if (!list.length) return 0
  return list.reduce((sum, r) => sum + r.rating, 0) / list.length
}

async function getProduct(id) {
  await delay(160)
  const database = dbm.readDB()
  const spu = database.spus.find((s) => s.id === id)
  if (!spu) throw new Error('商品不存在或已下架')
  const merchant = database.merchants.find((m) => m.id === spu.merchantId) || {}
  const skus = sellableSkus(spu, database)
  return {
    spu: Object.assign({}, spu, { imageUrls: spu.images.map(fmt.image) }),
    merchant,
    skus: skus.map((s) => ({
      sku: s.sku,
      offers: s.offers,
      minPrice: s.minPrice,
      maxPrice: s.maxPrice,
      minPriceText: fmt.money(s.minPrice),
      totalStock: s.totalStock,
    })),
    reviews: database.reviews
      .filter((r) => r.spuId === spu.id && r.status === 'visible')
      .map((r) => Object.assign({}, r, { dateText: fmt.relativeDay(r.createdAt) })),
    rating: avgRating(database, spu.id),
  }
}

async function getCheckoutInfo(offerId) {
  await delay(140)
  requireCustomer()
  const database = dbm.readDB()
  const offer = database.offers.find((o) => o.id === offerId)
  if (!offer) throw new Error('报价不存在或已失效')
  const spu = database.spus.find((s) => s.id === offer.spuId)
  const sku = spu && spu.skus.find((s) => s.id === offer.skuId)
  const merchant = database.merchants.find((m) => m.id === offer.merchantId)
  if (!spu || !sku || !merchant) throw new Error('商品信息不完整')
  const user = currentUser()
  return {
    spu: Object.assign({}, spu, { imageUrl: fmt.image(spu.images[0]) }),
    sku,
    offer,
    priceText: fmt.money(offer.price),
    merchant,
    addresses: database.addresses.filter((a) => a.customerId === user.id),
    sellable: isOfferSellable(offer) && spu.status === 'on_sale',
  }
}

async function createOrder(input) {
  await delay(180)
  const user = requireCustomer()
  const database = dbm.readDB()
  const spu = database.spus.find((s) => s.id === input.spuId)
  const offer = database.offers.find((o) => o.id === input.offerId)
  const address = database.addresses.find((a) => a.id === input.addressId && a.customerId === user.id)
  if (!spu || !offer) throw new Error('商品或报价不存在')
  if (!address) throw new Error('请选择收货地址')
  if (spu.status !== 'on_sale') throw new Error('商品已下架，暂时无法下单')
  const merchant = database.merchants.find((m) => m.id === offer.merchantId)
  if (!merchant || merchant.status !== 'approved') throw new Error('商家资质异常，暂时无法下单')
  if (!isOfferSellable(offer)) throw new Error('报价已失效，请重新选择')
  if (!input.qty || input.qty < 1) throw new Error('数量至少为 1')
  if (offer.stock < input.qty) throw new Error('库存仅剩 ' + offer.stock + ' 件')

  if (input.clientToken) {
    const dup = database.orders.find((o) => o.clientToken === input.clientToken)
    if (dup) return dup
  }

  const at = nowIso()
  const order = {
    id: dbm.uid('ord'),
    no: 'LM' + at.slice(0, 10).replace(/-/g, '') + ('000' + (database.orders.length + 1)).slice(-4),
    customerId: user.id,
    customerName: user.name,
    merchantId: merchant.id,
    merchantName: merchant.brand,
    items: [
      {
        id: dbm.uid('item'),
        spuId: spu.id,
        skuId: offer.skuId,
        offerId: offer.id,
        merchantId: merchant.id,
        merchantName: merchant.brand,
        title: spu.title,
        image: fmt.image(spu.images[0]),
        skuLabel: (spu.skus.find((s) => s.id === offer.skuId) || {}).label || '',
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
    timeline: [{ at: at, status: 'created', text: '提交订单，成交快照已锁定，等待支付', operator: '顾客' }],
    ship: null,
    payment: null,
    payDeadline: new Date(Date.now() + PAYMENT_TTL).toISOString(),
    cancelReason: null,
    createdAt: at,
    updatedAt: at,
    clientToken: input.clientToken,
  }
  offer.stock -= input.qty
  database.orders.unshift(order)
  dbm.writeDB(database)
  return order
}

function expireUnpaid(database) {
  let changed = false
  const now = Date.now()
  database.orders.forEach((order) => {
    if (order.status !== 'pending_payment' || !order.payDeadline) return
    if (new Date(order.payDeadline).getTime() > now) return
    order.items.forEach((item) => {
      const offer = database.offers.find((o) => o.id === item.offerId)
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
  if (changed) dbm.writeDB(database)
}

function decorateOrder(order) {
  const meta = fmt.orderMeta(order.status)
  return Object.assign({}, order, {
    statusLabel: meta.label,
    statusTone: meta.tone,
    statusHint: meta.hint,
    amountText: fmt.money(order.amount),
    createdAtText: fmt.dateTime(order.createdAt),
    updatedAtText: fmt.dateTime(order.updatedAt),
    payDeadlineText: order.payDeadline ? fmt.dateTime(order.payDeadline) : '',
    itemsText: order.items.map((i) => i.title).join('、'),
    items: order.items.map((item) =>
      Object.assign({}, item, {
        image: fmt.image(item.image),
        unitPriceText: fmt.money(item.unitPrice),
      }),
    ),
    count: order.items.reduce((sum, i) => sum + i.qty, 0),
  })
}

async function listOrders() {
  await delay(140)
  const user = requireCustomer()
  const database = dbm.readDB()
  expireUnpaid(database)
  return database.orders
    .filter((o) => o.customerId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(decorateOrder)
}

async function getOrder(id) {
  await delay(140)
  const user = requireCustomer()
  const database = dbm.readDB()
  expireUnpaid(database)
  const order = database.orders.find((o) => o.id === id)
  if (!order) throw new Error('订单不存在')
  if (order.customerId !== user.id) throw new Error('无权查看该订单')
  return Object.assign(decorateOrder(order), {
    timelineView: order.timeline.map((n, index) => ({
      key: index,
      text: n.text,
      operator: n.operator,
      atText: fmt.dateTime(n.at),
    })),
    paymentLabel: order.payment ? order.payment.methodLabel : '',
    paymentTime: order.payment ? fmt.dateTime(order.payment.paidAt) : '',
    shipTime: order.ship ? fmt.dateTime(order.ship.shippedAt) : '',
  })
}

async function payOrder(orderId, method) {
  await delay(500)
  const user = requireCustomer()
  const database = dbm.readDB()
  expireUnpaid(database)
  const order = database.orders.find((o) => o.id === orderId)
  if (!order) throw new Error('订单不存在')
  if (order.customerId !== user.id) throw new Error('只能支付自己的订单')
  if (order.status !== 'pending_payment') throw new Error('当前订单状态不支持支付')
  if (order.payDeadline && new Date(order.payDeadline).getTime() < Date.now()) throw new Error('支付超时，订单已取消')

  const at = nowIso()
  const label = fmt.paymentMethods[method] || '在线支付'
  order.payment = {
    method: method,
    methodLabel: label,
    transactionId: 'PAY' + at.replace(/\D/g, '').slice(2, 14),
    amount: order.amount,
    paidAt: at,
    sandbox: true,
  }
  order.status = 'pending_confirm'
  order.payDeadline = null
  order.updatedAt = at
  order.timeline.push(
    { at: at, status: 'paid', text: '支付成功，等待商家确认', operator: label },
    { at: at, status: 'pending_confirm', text: '商家将尽快确认订单', operator: '系统' },
  )
  dbm.writeDB(database)
  return decorateOrder(order)
}

async function cancelOrder(id) {
  await delay(140)
  const user = requireCustomer()
  const database = dbm.readDB()
  expireUnpaid(database)
  const order = database.orders.find((o) => o.id === id)
  if (!order) throw new Error('订单不存在')
  if (order.customerId !== user.id) throw new Error('无权操作该订单')
  if (order.status !== 'pending_payment' && order.status !== 'pending_confirm')
    throw new Error('商家已确认订单，如需取消请联系商家')
  order.items.forEach((item) => {
    const offer = database.offers.find((o) => o.id === item.offerId)
    if (offer) offer.stock += item.qty
  })
  const refund = order.payment ? '，支付款项按原路退回（模拟）' : ''
  order.status = 'cancelled'
  order.cancelReason = '顾客取消'
  order.payDeadline = null
  order.updatedAt = nowIso()
  order.timeline.push({
    at: order.updatedAt,
    status: 'cancelled',
    text: '顾客取消' + refund + '，库存已释放',
    operator: '顾客',
  })
  dbm.writeDB(database)
  return decorateOrder(order)
}

async function confirmReceipt(id) {
  await delay(140)
  const user = requireCustomer()
  const database = dbm.readDB()
  const order = database.orders.find((o) => o.id === id)
  if (!order) throw new Error('订单不存在')
  if (order.customerId !== user.id) throw new Error('无权操作该订单')
  if (order.status !== 'shipped') throw new Error('当前订单状态不支持确认收货')
  order.status = 'completed'
  order.updatedAt = nowIso()
  order.timeline.push({
    at: order.updatedAt,
    status: 'completed',
    text: '顾客确认收货，订单完成',
    operator: '顾客',
  })
  dbm.writeDB(database)
  return decorateOrder(order)
}

async function submitReview(input) {
  await delay(140)
  const user = requireCustomer()
  const database = dbm.readDB()
  const order = database.orders.find((o) => o.id === input.orderId)
  if (!order) throw new Error('订单不存在')
  if (order.customerId !== user.id) throw new Error('只能评价自己的订单')
  if (order.status !== 'completed') throw new Error('订单完成后才能评价')
  const item = order.items.find((i) => i.id === input.orderItemId)
  if (!item) throw new Error('订单商品不存在')
  if (item.reviewed) throw new Error('该商品已评价过了')
  if (!input.rating || input.rating < 1 || input.rating > 5) throw new Error('请选择 1–5 星评分')
  if (!input.content || input.content.trim().length < 5) throw new Error('评价内容至少 5 个字')

  database.reviews.unshift({
    id: dbm.uid('rev'),
    orderId: order.id,
    orderItemId: item.id,
    spuId: item.spuId,
    customerId: user.id,
    customerName: user.name,
    rating: input.rating,
    content: input.content.trim(),
    createdAt: nowIso(),
    status: 'visible',
  })
  item.reviewed = true
  dbm.writeDB(database)
}

async function listAddresses() {
  await delay(100)
  const user = requireCustomer()
  return dbm.readDB().addresses.filter((a) => a.customerId === user.id)
}

async function saveAddress(input) {
  await delay(120)
  const user = requireCustomer()
  const database = dbm.readDB()
  if (!input.receiver || !input.receiver.trim()) throw new Error('请填写收货人')
  if (!/^1[3-9]\d{9}$/.test((input.phone || '').replace(/\s/g, ''))) throw new Error('手机号格式不正确')
  if (!input.region || !input.region.trim()) throw new Error('请填写所在地区')
  if (!input.detail || !input.detail.trim()) throw new Error('请填写详细地址')
  const mine = database.addresses.filter((a) => a.customerId === user.id)
  if (input.id) {
    const target = mine.find((a) => a.id === input.id)
    if (!target) throw new Error('只能修改本人的地址')
    target.receiver = input.receiver
    target.phone = input.phone
    target.region = input.region
    target.detail = input.detail
    if (input.isDefault) mine.forEach((a) => (a.isDefault = a.id === target.id))
    dbm.writeDB(database)
    return target
  }
  const address = {
    id: dbm.uid('addr'),
    customerId: user.id,
    receiver: input.receiver,
    phone: input.phone,
    region: input.region,
    detail: input.detail,
    isDefault: mine.length === 0 || !!input.isDefault,
  }
  if (address.isDefault) mine.forEach((a) => (a.isDefault = false))
  database.addresses.push(address)
  dbm.writeDB(database)
  return address
}

async function removeAddress(id) {
  await delay(100)
  const user = requireCustomer()
  const database = dbm.readDB()
  const index = database.addresses.findIndex((a) => a.id === id && a.customerId === user.id)
  if (index < 0) throw new Error('只能删除本人的地址')
  database.addresses.splice(index, 1)
  dbm.writeDB(database)
}

async function getImageCandidates() {
  await delay(80)
  const database = dbm.readDB()
  const result = []
  features.forEach((entry) => {
    const spu = database.spus.find((s) => imageName(s.images[0]) === entry.name)
    if (!spu) return
    const skus = sellableSkus(spu, database)
    if (!skus.length) return
    result.push({
      name: entry.name,
      feature: entry.feature,
      spuId: spu.id,
      title: spu.title,
      image: fmt.image(spu.images[0]),
      minPriceText: fmt.money(Math.min.apply(null, skus.map((s) => s.minPrice))),
      skuCount: skus.length,
      space: spu.space,
      style: spu.style,
    })
  })
  return result
}

function resetDemoData() {
  dbm.resetDB()
}

module.exports = {
  login,
  register,
  resetPassword,
  updateProfile,
  logout,
  currentUser,
  getSettings,
  getCategories,
  search,
  getProduct,
  productCode: async () => null,
  getCheckoutInfo,
  createOrder,
  listOrders,
  getOrder,
  payOrder,
  cancelOrder,
  confirmReceipt,
  submitReview,
  listAddresses,
  saveAddress,
  removeAddress,
  getImageCandidates,
  resetDemoData,
}
