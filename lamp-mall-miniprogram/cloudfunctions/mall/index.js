const crypto = require('crypto')
const https = require('https')

const IMAGE_SEARCH_BASE = (process.env.SEARCH_API_BASE || '').replace(/\/$/, '')
const cloud = require('wx-server-sdk')
const seed = require('./seed.json')
const { createOrderWorkflow, readDocument, setDocument, timeoutAction } = require('./order-workflow')
const { decodeImage, MAX_JOB_AGE_MS } = require('./image-jobs')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const orderDb = cloud.database({ throwOnNotFound: false })
const orderWorkflow = createOrderWorkflow(orderDb, true)
const _ = db.command

async function writeAudit(actor, action, targetType, targetId, targetLabel, before, after, note) {
  try {
    await db.collection('auditLogs').add({
      data: {
        id: 'log-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        at: nowIso(),
        operatorId: actor.id,
        operatorName: actor.brand || actor.name || actor.contactName || '商家',
        action,
        targetType,
        targetId,
        targetLabel,
        before,
        after,
        note: note || '',
      },
    })
  } catch (e) {
    /* 审计失败不阻断业务 */
  }
}


function smsConfig() {
  return {
    secretId: process.env.SMS_SECRET_ID || '',
    secretKey: process.env.SMS_SECRET_KEY || '',
    sdkAppId: process.env.SMS_SDK_APP_ID || '',
    signName: process.env.SMS_SIGN_NAME || '',
    templateId: process.env.SMS_TEMPLATE_ID || '',
    region: process.env.SMS_REGION || 'ap-guangzhou',
  }
}

function hmac256(key, text) {
  return crypto.createHmac('sha256', key).update(text, 'utf8').digest()
}

function sha256Hex(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex')
}


function aliyunSmsConfig() {
  let local = {}
  try {
    local = require('./aliyun-sms.local')
  } catch (e) {
    local = {}
  }
  return {
    accessKeyId: local.accessKeyId || process.env.ALIYUN_ACCESS_KEY_ID || '',
    accessKeySecret: local.accessKeySecret || process.env.ALIYUN_ACCESS_KEY_SECRET || '',
    signName: local.signName || process.env.ALIYUN_SMS_SIGN_NAME || '',
    templateCode: local.templateCode || process.env.ALIYUN_SMS_TEMPLATE_CODE || '',
    regionId: local.regionId || process.env.ALIYUN_SMS_REGION || 'cn-hangzhou',
  }
}

function aliyunEncode(value) {
  return encodeURIComponent(String(value))
    .replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())
}

function aliyunRpc(params) {
  const cfg = aliyunSmsConfig()
  const payload = Object.assign({}, params, {
    AccessKeyId: cfg.accessKeyId,
    Format: 'JSON',
    RegionId: cfg.regionId,
    SignatureMethod: 'HMAC-SHA1',
    SignatureNonce: crypto.randomBytes(16).toString('hex'),
    SignatureVersion: '1.0',
    Timestamp: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    Version: '2017-05-25',
  })
  const canonical = Object.keys(payload)
    .sort()
    .map((key) => aliyunEncode(key) + '=' + aliyunEncode(payload[key]))
    .join('&')
  const stringToSign = 'POST&%2F&' + aliyunEncode(canonical)
  const signature = crypto.createHmac('sha1', cfg.accessKeySecret + '&').update(stringToSign).digest('base64')
  const body = canonical + '&Signature=' + aliyunEncode(signature)
  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: 'dypnsapi.aliyuncs.com',
      method: 'POST',
      path: '/',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(body),
      },
    }, (res) => {
      let raw = ''
      res.on('data', (chunk) => { raw += chunk })
      res.on('end', () => {
        let result
        try {
          result = JSON.parse(raw)
        } catch (e) {
          return reject(new Error('短信服务返回异常'))
        }
        if (!result || result.Code !== 'OK') {
          return reject(new Error('短信发送失败：' + ((result && (result.Message || result.Code)) || '未知错误')))
        }
        resolve(result)
      })
    })
    req.on('error', reject)
    req.write(body)
    req.end()
  })
}

async function sendAliyunSmsCode(phone) {
  const cfg = aliyunSmsConfig()
  if (!cfg.accessKeyId || !cfg.accessKeySecret || !cfg.signName || !cfg.templateCode) {
    throw new Error('短信服务未配置')
  }
  return aliyunRpc({
    Action: 'SendSmsVerifyCode',
    PhoneNumber: phone,
    SignName: cfg.signName,
    TemplateCode: cfg.templateCode,
    TemplateParam: JSON.stringify({ code: '##code##', min: '5' }),
    CodeLength: '6',
    ValidTime: '300',
    Interval: '60',
  })
}

async function checkAliyunSmsCode(phone, code) {
  const cfg = aliyunSmsConfig()
  if (!cfg.accessKeyId || !cfg.accessKeySecret) throw new Error('短信服务未配置')
  try {
    const result = await aliyunRpc({
      Action: 'CheckSmsVerifyCode',
      PhoneNumber: phone,
      VerifyCode: code,
      CountryCode: '86',
    })
    const model = result.Model || {}
    return model.VerifyResult === true || model.VerifyResult === 'true' || model.VerifyResult === 'PASS'
  } catch (e) {
    // 验证码错误/过期时阿里云会返回非 OK，不应误报成“短信发送失败”
    return false
  }
}

async function sendTencentSms(phone, code) {
  const cfg = smsConfig()
  if (!cfg.secretId || !cfg.secretKey || !cfg.sdkAppId || !cfg.signName || !cfg.templateId) {
    throw new Error('短信服务未配置，请联系平台管理员')
  }
  const host = 'sms.tencentcloudapi.com'
  const payload = JSON.stringify({
    PhoneNumberSet: ['+86' + phone],
    SmsSdkAppId: cfg.sdkAppId,
    SignName: cfg.signName,
    TemplateId: cfg.templateId,
    TemplateParamSet: [code],
  })
  const timestamp = Math.floor(Date.now() / 1000)
  const date = new Date(timestamp * 1000).toISOString().slice(0, 10)
  const canonicalHeaders = 'content-type:application/json; charset=utf-8\nhost:' + host + '\nx-tc-action:sendsms\n'
  const signedHeaders = 'content-type;host;x-tc-action'
  const canonicalRequest = 'POST\n/\n\n' + canonicalHeaders + '\n' + signedHeaders + '\n' + sha256Hex(payload)
  const credentialScope = date + '/sms/tc3_request'
  const stringToSign = 'TC3-HMAC-SHA256\n' + timestamp + '\n' + credentialScope + '\n' + sha256Hex(canonicalRequest)
  const secretDate = hmac256('TC3' + cfg.secretKey, date)
  const secretService = hmac256(secretDate, 'sms')
  const secretSigning = hmac256(secretService, 'tc3_request')
  const signature = crypto.createHmac('sha256', secretSigning).update(stringToSign, 'utf8').digest('hex')
  const authorization = 'TC3-HMAC-SHA256 Credential=' + cfg.secretId + '/' + credentialScope + ', SignedHeaders=' + signedHeaders + ', Signature=' + signature
  const body = await new Promise((resolve, reject) => {
    const req = https.request({
      hostname: host,
      method: 'POST',
      path: '/',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        Host: host,
        Authorization: authorization,
        'X-TC-Action': 'SendSms',
        'X-TC-Version': '2021-01-11',
        'X-TC-Timestamp': String(timestamp),
        'X-TC-Region': cfg.region,
      },
    }, (res) => {
      let raw = ''
      res.on('data', (chunk) => { raw += chunk })
      res.on('end', () => resolve(raw))
    })
    req.on('error', reject)
    req.write(payload)
    req.end()
  })
  let result
  try {
    result = JSON.parse(body)
  } catch (e) {
    throw new Error('短信服务返回异常')
  }
  if (result.Response && result.Response.Error) {
    throw new Error('短信发送失败：' + result.Response.Error.Message)
  }
  const status = result.Response && result.Response.SendStatusSet && result.Response.SendStatusSet[0]
  if (status && status.Code && status.Code !== 'Ok') {
    throw new Error('短信发送失败：' + (status.Message || status.Code))
  }
  return true
}


async function verifyCustomerSmsCode(phone, code) {
  const aliyun = aliyunSmsConfig()
  if (aliyun.accessKeyId && aliyun.accessKeySecret) {
    const verified = await checkAliyunSmsCode(phone, code)
    if (!verified) throw new Error('验证码错误')
    return
  }
  if (code !== '123456') throw new Error('验证码错误')
}

async function ensureSmsCollection() {
  try {
    await db.createCollection('sms_codes')
  } catch (e) {
    /* already exists */
  }
}

const PAY_TTL = 15 * 60 * 1000
const MERCHANT_PASSWORDS = { '13900000001': '123456', '13900000002': '123456' }
const COLLECTIONS = ['users', 'categories', 'merchants', 'spus', 'offers', 'orders', 'reviews', 'addresses', 'merchant_sessions', 'auditLogs', 'image_jobs']

let readyPromise = null

const nowIso = () => new Date().toISOString()
const pad = (n) => (n < 10 ? '0' + n : '' + n)

function dateTime(input) {
  if (!input) return '—'
  const d = new Date(input)
  if (isNaN(d.getTime())) return input
  return (
    d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
  )
}

function dateOnly(input) {
  return dateTime(input).slice(0, 10)
}

function money(value) {
  const n = Math.round((Number(value) || 0) * 100) / 100
  return (n % 1 === 0 ? String(n) : n.toFixed(2)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

function img(src) {
  if (!src) return ''
  if (src.indexOf('/img/') === 0) return '/assets/products/' + src.slice(5).replace(/\.svg$/, '.jpg')
  return src
}

function imageName(src) {
  if (!src) return ''
  return src.replace(/^.*\//, '').replace(/\.(svg|jpg|png)$/, '')
}

function postImageToSearch(buffer, category, topK) {
  return new Promise((resolve, reject) => {
    if (!IMAGE_SEARCH_BASE) throw new Error('云函数直连图搜未配置')
    const target = new URL(IMAGE_SEARCH_BASE + '/api/customer/search/image')
    if (target.protocol !== 'https:') throw new Error('云函数直连图搜需要 HTTPS 地址')
    target.searchParams.set('top_k', String(topK || 5))
    if (category) target.searchParams.set('category', String(category))
    const boundary = '----LampMall' + Date.now()
    const head = Buffer.from(
      '--' + boundary + '\r\n' +
      'Content-Disposition: form-data; name="file"; filename="query.jpg"\r\n' +
      'Content-Type: image/jpeg\r\n\r\n',
    )
    const tail = Buffer.from('\r\n--' + boundary + '--\r\n')
    const body = Buffer.concat([head, buffer, tail])
    const req = https.request({
      hostname: target.hostname,
      port: target.port || 443,
      path: target.pathname + target.search,
      method: 'POST',
      headers: {
        'content-type': 'multipart/form-data; boundary=' + boundary,
        'content-length': body.length,
      },
    }, (res) => {
      let text = ''
      res.on('data', (chunk) => { text += chunk })
      res.on('end', () => {
        try {
          const parsed = JSON.parse(text)
          if (!parsed || parsed.code !== 200 || !parsed.data) throw new Error((parsed && parsed.message) || '搜图服务返回异常')
          resolve(parsed.data)
        } catch (e) {
          reject(e)
        }
      })
    })
    req.on('error', reject)
    req.setTimeout(12000, () => req.destroy(new Error('图搜服务响应超时')))
    req.write(body)
    req.end()
  })
}

async function resolveImages(list) {
  const urls = (list || []).map(img)
  const cloudIds = urls.filter((src) => src && src.indexOf('cloud://') === 0)
  if (!cloudIds.length) return urls
  try {
    const res = await cloud.getTempFileURL({ fileList: cloudIds })
    const map = {}
    for (const item of res.fileList || []) {
      if (item.fileID && item.tempFileURL) map[item.fileID] = item.tempFileURL
    }
    return urls.map((src) => map[src] || src)
  } catch (e) {
    return urls
  }
}

const ORDER_META = {
  pending_payment: { label: '待支付', tone: 'amber', hint: '请在 15 分钟内完成支付，超时自动取消' },
  pending_confirm: { label: '待确认', tone: 'blue', hint: '等待商家确认；超过 24 小时未确认将自动取消' },
  pending_ship: { label: '待发货', tone: 'blue', hint: '商家正在备货；超过 48 小时未发货将自动取消' },
  shipped: { label: '已发货', tone: 'green', hint: '商家已发货；超过 7 天未确认收货将自动完成' },
  completed: { label: '已完成', tone: 'gray', hint: '已确认收货，可评价商品' },
  cancelled: { label: '已取消', tone: 'red', hint: '订单已取消，库存已释放' },
}

function orderMeta(status) {
  return ORDER_META[status] || { label: status, tone: 'gray', hint: '' }
}

function decorateOrder(order) {
  const meta = orderMeta(order.status)
  return Object.assign({}, order, {
    id: order._id || order.id,
    statusLabel: meta.label,
    statusTone: meta.tone,
    statusHint: meta.hint,
    amountText: money(order.amount),
    createdAtText: dateTime(order.createdAt),
    updatedAtText: dateTime(order.updatedAt),
    payDeadlineText: order.payDeadline ? dateTime(order.payDeadline) : '',
    itemsText: order.items.map((i) => i.title).join('、'),
    items: order.items.map((item) =>
      Object.assign({}, item, {
        image: img(item.image),
        unitPriceText: money(item.unitPrice),
      }),
    ),
    count: order.items.reduce((sum, i) => sum + i.qty, 0),
    timelineView: (order.timeline || []).map((n, index) => ({
      key: index,
      status: n.status,
      text: n.text,
      operator: n.operator,
      atText: dateTime(n.at),
    })),
    paymentLabel: order.payment ? order.payment.methodLabel : '',
    paymentTime: order.payment ? dateTime(order.payment.paidAt) : '',
    shipTime: order.ship ? dateTime(order.ship.shippedAt) : '',
  })
}

function unwrapDoc(value) {
  if (value && value.data && typeof value.data === 'object' && !value.id && !value.merchantId) return value.data
  return value
}

async function allDocs(name, where) {  const out = []
  let skip = 0
  while (true) {
    const query = where ? db.collection(name).where(where) : db.collection(name)
    const res = await query.skip(skip).limit(100).get()
    out.push.apply(
      out,
      res.data.map((doc) => (doc && doc.data && typeof doc.data === 'object' ? { ...doc.data, _id: doc._id } : doc)),
    )
    if (res.data.length < 100) break
    skip += 100
  }
  return out
}

async function createCollections() {
  for (const name of COLLECTIONS) {
    try {
      await db.createCollection(name)
    } catch (e) {
      // 已存在则忽略
    }
  }
}

async function seedCollections() {
  const groups = [
    ['merchants', seed.merchants],
    ['spus', seed.spus],
    ['offers', seed.offers],
    ['reviews', seed.reviews],
    // categories 放最后：只有整套数据写完，count 才会 > 0，失败后可重试
    ['categories', seed.categories],
  ]
  for (const group of groups) {
    const name = group[0]
    const docs = group[1] || []
    for (let i = 0; i < docs.length; i += 10) {
      await Promise.all(
        docs.slice(i, i + 10).map((doc) => {
          const data = Object.assign({}, doc)
          return db.collection(name).doc(doc.id).set({ data })
        }),
      )
    }
  }
}


const ORDER_TIMEOUTS = {
  confirmMs: 24 * 60 * 60 * 1000,
  shipMs: 48 * 60 * 60 * 1000,
  receiptMs: 7 * 24 * 60 * 60 * 1000,
}

function ageMs(value, now) {
  if (!value) return 0
  const at = new Date(value).getTime()
  return Number.isFinite(at) ? now - at : 0
}

async function applyOrderTimeouts() {
  const orders = await allDocs('orders')
  const now = Date.now()
  const at = nowIso()
  for (const order of orders) {
    if (order.stockManaged) {
      if (timeoutAction(order, now)) {
        try {
          await orderWorkflow.change(order._id || order.id, { actor: { id: 'system', name: '系统' }, timeout: true })
        } catch (error) {
          console.error('[order-timeout]', order.id, error.message)
        }
      }
      continue
    }
    if (!order.timeoutEnabled || order.status === 'cancelled' || order.status === 'completed') continue
    let nextStatus = ''
    let reason = ''
    if (order.status === 'pending_confirm' && ageMs(order.createdAt, now) > ORDER_TIMEOUTS.confirmMs) {
      nextStatus = 'cancelled'
      reason = '商家超时未确认，订单自动取消，库存已释放'
    } else if (order.status === 'pending_ship' && ageMs(order.updatedAt, now) > ORDER_TIMEOUTS.shipMs) {
      nextStatus = 'cancelled'
      reason = '商家超时未发货，订单自动取消，库存已释放'
    } else if (order.status === 'shipped' && ageMs((order.ship && order.ship.shippedAt) || order.updatedAt, now) > ORDER_TIMEOUTS.receiptMs) {
      nextStatus = 'completed'
    }
    if (!nextStatus) continue
    if (nextStatus === 'cancelled') {
      for (const item of order.items || []) {
        if (!item.offerId) continue
        try {
          await db.collection('offers').doc(item.offerId).update({ data: { stock: _.inc(item.qty) } })
        } catch (e) {
          /* ignore */
        }
      }
    }
    const timeline = (order.timeline || []).concat([{
      at,
      status: nextStatus,
      text: nextStatus === 'completed' ? '发货 7 天未确认收货，系统自动完成订单' : reason,
      operator: '系统',
    }])
    try {
      await db.collection('orders').doc(order.id || order._id).update({
        data: { status: nextStatus, cancelReason: nextStatus === 'cancelled' ? reason : order.cancelReason, updatedAt: at, timeline },
      })
      await db.collection('auditLogs').add({
        data: {
          id: 'log-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          at,
          operatorId: 'system',
          operatorName: '系统',
          action: nextStatus === 'completed' ? '订单超时自动完成' : '订单超时自动取消',
          targetType: 'order',
          targetId: order.id || order._id,
          targetLabel: order.no,
          before: order.status,
          after: nextStatus,
          note: nextStatus === 'completed' ? '发货 7 天未确认收货' : reason,
        },
      })
    } catch (e) {
      /* ignore */
    }
  }
}

async function ensureReady() {
  if (!readyPromise) {
    readyPromise = (async () => {
      const count = await db.collection('categories').count().catch(() => null)
      if (!count || count.total === 0) {
        await createCollections()
        const after = await db.collection('categories').count().catch(() => null)
        if (!after || after.total === 0) await seedCollections()
      }
      return true
    })().catch((err) => {
      readyPromise = null
      throw err
    })
  }
  return readyPromise
}

async function getUser(openid) {
  try {
    const res = await db.collection('users').doc(openid).get()
    if (res.data && res.data.status === 'disabled') throw new Error('账号已被平台禁用，请联系客服')
    return res.data
  } catch (e) {
    if (e.message && e.message.indexOf('账号已被平台禁用') >= 0) throw e
    const user = {
      _id: openid,
      name: '微信用户',
      phone: '',
      role: 'customer',
      createdAt: nowIso(),
    }
    const { _id, ...userData } = user
    await db.collection('users').doc(openid).set({ data: userData })
    return user
  }
}

function offerSellable(offer, merchants, now) {
  if (!offer || offer.status !== 'active' || offer.stock <= 0) return false
  const merchant = merchants.find((m) => m.id === offer.merchantId)
  if (!merchant || merchant.status !== 'approved') return false
  const at = now || Date.now()
  const from = new Date(offer.validFrom).getTime()
  const to = new Date(offer.validTo).getTime()
  return (!from || from <= at) && (!to || to > at)
}

async function currentProfitRate() {
  try {
    const res = await db.collection('settings').doc('platform').get()
    const data = res && res.data
    const settings = data && data.data ? data.data : data || {}
    return Number(settings.profitRate) || 1.2
  } catch (e) {
    return 1.2
  }
}

function buildCard(spu, offers, merchants, profitRate) {
  if (spu.status !== 'on_sale') return null
  const merchant = merchants.find((m) => m.id === spu.merchantId)
  if (!merchant || merchant.status !== 'approved') return null
  const skus = spu.skus
    .map((sku) => {
      const list = offers
        .filter((o) => o.spuId === spu.id && o.skuId === sku.id && offerSellable(o, merchants))
        .sort((a, b) => a.price - b.price)
      if (!list.length) return null
      return {
        minPrice: Math.min.apply(null, list.map((o) => o.price)),
        maxPrice: Math.max.apply(null, list.map((o) => o.price)),
        merchantIds: list.map((o) => o.merchantId),
        colorTemp: sku.spec.colorTemp,
        power: sku.spec.power,
      }
    })
    .filter(Boolean)
  if (!skus.length) return null
  const merchantIds = []
  skus.forEach((s) => s.merchantIds.forEach((id) => merchantIds.indexOf(id) < 0 && merchantIds.push(id)))
  const colorTemps = skus.map((s) => s.colorTemp).filter((v, i, arr) => v && arr.indexOf(v) === i)
  const powers = skus.map((s) => s.power).filter((v, i, arr) => v && arr.indexOf(v) === i)
  const coverList = spu.miniImages && spu.miniImages.length ? spu.miniImages : spu.images
  const minOfferPrice = Math.min.apply(null, skus.map((s) => s.minPrice))
  const maxOfferPrice = Math.max.apply(null, skus.map((s) => s.maxPrice))
  const rate = Number(profitRate) || 1.2
  const minPrice = Math.round(minOfferPrice * rate * 100) / 100
  const maxPrice = Math.round(maxOfferPrice * rate * 100) / 100
  const platformPrice = minPrice
  return {
    id: spu.id,
    title: spu.title,
    subtitle: spu.subtitle,
    brand: spu.brand,
    image: img(coverList[0]),
    imageName: imageName(coverList[0]),
    space: spu.space,
    style: spu.style,
    categoryId: spu.categoryId,
    minPrice,
    maxPrice,
    minPriceText: money(minPrice),
    maxPriceText: money(maxPrice),
    platformPrice,
    platformPriceText: platformPrice > 0 ? money(platformPrice) : '',
    skuCount: skus.length,
    merchantCount: merchantIds.length,
    sales: spu.sales,
    colorTemps,
    powers,
  }
}

async function resolveCardImages(cards) {
  const urls = cards.map((card) => card.image)
  const resolved = await resolveImages(urls)
  cards.forEach((card, index) => { card.image = resolved[index] || card.image })
  return cards
}

async function loadCatalog() {
  const [spus, offers, merchants] = await Promise.all([
    allDocs('spus'),
    allDocs('offers'),
    allDocs('merchants'),
  ])
  return { spus, offers, merchants }
}

async function loadAddresses(openid) {
  const list = await allDocs('addresses', { customerId: openid })
  return list
    .map((a) => Object.assign({}, a, { id: a._id }))
    .sort((a, b) => (b.isDefault ? 1 : 0) - (a.isDefault ? 1 : 0))
}

async function requireMerchant(token, allowPending) {
  if (!token) throw new Error('请先登录商家工作台')
  let session
  try {
    session = (await db.collection('merchant_sessions').doc(token).get()).data
  } catch (e) {
    session = null
  }
  if (!session || session.expiresAt < Date.now()) throw new Error('登录已过期，请重新登录')
  try {
    await db.collection('merchant_sessions').doc(token).update({
      data: { expiresAt: Date.now() + 30 * 24 * 3600 * 1000 },
    })
  } catch (e) {
    // 会话续期失败不阻断当前请求
  }
  const merchant = (await allDocs('merchants')).find((m) => m.id === session.merchantId)
  if (!merchant) throw new Error('商家档案不存在')
  if (!allowPending && merchant.status !== 'approved') throw new Error('商家资质未通过审核，暂时不能进入工作台')
  return merchant
}

async function handle(action, payload, openid, customerPhone, token) {
  const customerId = customerPhone ? 'phone-' + customerPhone : openid
  await ensureReady()
  switch (action) {
    case 'init': {
      const count = await db.collection('categories').count()
      return { seeded: count.total > 0, categories: count.total }
    }
    case 'login': {
      const user = await getUser(openid)
      return {
        id: openid,
        name: user.name,
        phone: user.phone || '',
        role: 'customer',
        username: user.username || '',
        avatar: user.avatar || '',
      }
    }
    case 'getSettings': {
      try {
        const res = await db.collection('settings').doc('platform').get()
        const data = res && res.data
        const settings = data && data.data ? data.data : data || null
        if (!settings) return settings
        for (const key of ['customerBanners', 'merchantBanners', 'qrCodes']) {
          if (!Array.isArray(settings[key])) continue
          for (const item of settings[key]) {
            if (item && item.cloudImage) {
              const urls = await resolveImages([item.cloudImage])
              if (urls[0]) item.image = urls[0]
            }
          }
        }
        return settings
      } catch (e) {
        return null
      }
    }
    case 'categories': {
      return (await allDocs('categories')).sort((a, b) => a.order - b.order)
    }
    case 'search': {
      const query = payload || {}
      const catalog = await loadCatalog()
      const profitRate = await currentProfitRate()
      let cards = catalog.spus.map((s) => buildCard(s, catalog.offers, catalog.merchants, profitRate)).filter(Boolean)
      const kw = (query.keyword || '').trim()
      if (kw) {
        const tokens = kw.split(/\s+/).filter(Boolean)
        cards = cards.filter((p) => {
          const text = [p.title, p.subtitle, p.brand, p.style, p.space].join(' ')
          return tokens.every((token) => text.indexOf(token) >= 0)
        })
      }
      if (query.categoryId) cards = cards.filter((p) => p.categoryId === query.categoryId)
      if (query.space) cards = cards.filter((p) => p.space === query.space)
      if (query.style) cards = cards.filter((p) => p.style === query.style)
      if (query.colorTemp) cards = cards.filter((p) => p.colorTemps.indexOf(query.colorTemp) >= 0)
      const sort = query.sort || 'recommend'
      cards.sort((a, b) => {
        if (sort === 'sales') return b.sales - a.sales
        if (sort === 'priceAsc') return a.minPrice - b.minPrice
        if (sort === 'priceDesc') return b.minPrice - a.minPrice
        return b.sales * 0.6 + b.merchantCount * 40 - (a.sales * 0.6 + a.merchantCount * 40)
      })
      return resolveCardImages(cards)
    }
    case 'product': {
      const catalog = await loadCatalog()
      const spu = catalog.spus.find((s) => s.id === payload.id)
      if (!spu) throw new Error('商品不存在或已下架')
      const merchant = catalog.merchants.find((m) => m.id === spu.merchantId) || {}
      const skus = spu.skus
        .map((sku) => {
          const list = catalog.offers
            .filter((o) => o.spuId === spu.id && o.skuId === sku.id && offerSellable(o, catalog.merchants))
            .sort((a, b) => a.price - b.price)
            .map((o) => ({
              offerId: o.id,
              merchantId: o.merchantId,
              merchantName: (catalog.merchants.find((m) => m.id === o.merchantId) || {}).brand || '未知商家',
              price: o.price,
              stock: o.stock,
              unit: o.unit || '件',
              validTo: o.validTo,
              note: o.note || '',
              image: o.image || '',
              serviceWechatId: o.serviceWechatId || '',
              serviceQrImage: o.serviceQrImage || '',
            }))
          if (!list.length) return null
          return {
            sku,
            offers: list,
            minPrice: Math.min.apply(null, list.map((o) => o.price)),
            maxPrice: Math.max.apply(null, list.map((o) => o.price)),
            totalStock: list.reduce((sum, o) => sum + o.stock, 0),
          }
        })
        .filter(Boolean)
      const reviews = (await allDocs('reviews', { spuId: spu.id }))
        .filter((r) => r.status === 'visible')
        .map((r) => Object.assign({}, r, { dateText: dateTime(r.createdAt) }))
      const rating = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0
      return {
        spu: Object.assign({}, spu, { imageUrls: await resolveImages(spu.miniImages && spu.miniImages.length ? spu.miniImages : spu.images) }),
        merchant,
        skus,
        reviews,
        rating,
      }
    }

    case 'loginByPhone': {
      const phone = String(payload.phone || '').trim()
      const password = String(payload.password || '')
      const id = 'phone-' + phone
      let user = null
      try {
        user = unwrapDoc((await db.collection('users').doc(id).get()).data)
      } catch (e) {
        user = null
      }
      const fallback = { '13800000001': '123456', '13800000002': '123456' }
      if (user && user.status === 'disabled') throw new Error('账号已被平台禁用，请联系客服')
      if (user && user.role && user.role !== 'customer') {
        throw new Error(user.role === 'merchant' ? '该手机号是商家账号，请使用商家端登录' : '该账号不能从顾客端登录')
      }
      const expected = user && user.password ? user.password : fallback[phone]
      if (!expected || expected !== password) throw new Error('手机号或密码不正确')
      const name = phone === '13800000001' ? '林小满' : phone === '13800000002' ? '周一鸣' : '用户' + phone.slice(-4)
      if (!user) {
        const data = { id, name, phone, role: 'customer', createdAt: nowIso() }
        await db.collection('users').doc(id).set({ data })
      }
      return {
        id,
        name: (user && user.name) || name,
        phone,
        role: 'customer',
        mode: 'phone',
        username: (user && user.username) || '',
        avatar: (user && user.avatar) || '',
      }
    }
    case 'updateProfile': {
      const user = await getUser(customerId)
      const username = String(payload.username !== undefined ? payload.username : (user.username || '')).trim()
      const avatar = payload.avatar !== undefined ? String(payload.avatar || '').trim() : String(user.avatar || '')
      if (username && (username.length < 2 || username.length > 16)) throw new Error('用户名需要 2-16 个字符')
      const users = await allDocs('users')
      if (username && users.some((u) => u.id !== (user.id || customerId) && (u.username === username || (!u.username && u.name === username)))) {
        throw new Error('用户名已被占用')
      }
      const data = Object.assign({}, user, { username, avatar })
      delete data._id
      await db.collection('users').doc(customerId).set({ data })
      return Object.assign({ id: customerId, name: user.name, phone: user.phone, role: 'customer' }, data)
    }
    case 'register': {
      const phone = String(payload.phone || '').trim()
      const password = String(payload.password || '')
      const code = String(payload.code || '')
      if (!/^1[3-9]\d{9}$/.test(phone)) throw new Error('手机号格式不正确')
      if (password.length < 8) throw new Error('密码至少 8 位')
      await verifyCustomerSmsCode(phone, code)
      const id = 'phone-' + phone
      try {
        const existing = unwrapDoc((await db.collection('users').doc(id).get()).data)
        if (existing && existing.password) throw new Error('该手机号已注册')
      } catch (e) {
        if (e.message === '该手机号已注册') throw e
      }
      const name = '用户' + phone.slice(-4)
      const data = { id, name, phone, role: 'customer', password, createdAt: nowIso() }
      await db.collection('users').doc(id).set({ data })
      return { id, name, phone, role: 'customer', mode: 'phone' }
    }
    case 'resetPassword': {
      const phone = String(payload.phone || '').trim()
      const password = String(payload.password || '')
      const code = String(payload.code || '')
      await verifyCustomerSmsCode(phone, code)
      if (password.length < 8) throw new Error('密码至少 8 位')
      const id = 'phone-' + phone
      let user = null
      try {
        user = unwrapDoc((await db.collection('users').doc(id).get()).data)
      } catch (e) {
        user = null
      }
      if (!user) throw new Error('该手机号尚未注册')
      const data = Object.assign({}, user, { password })
      delete data._id
      await db.collection('users').doc(id).set({ data })
      return { id, phone, role: 'customer' }
    }
    case 'checkout': {
      await ensureReady()
      const catalog = await loadCatalog()
      const offer = catalog.offers.find((o) => o.id === payload.offerId)
      if (!offer) throw new Error('报价不存在或已失效')
      const spu = catalog.spus.find((s) => s.id === offer.spuId)
      const sku = spu && spu.skus.find((s) => s.id === offer.skuId)
      const merchant = catalog.merchants.find((m) => m.id === offer.merchantId)
      if (!spu || !sku || !merchant) throw new Error('商品信息不完整')
      const addresses = await loadAddresses(customerId)
      return {
        spu: Object.assign({}, spu, { imageUrl: img(spu.images[0]) }),
        sku,
        offer,
        priceText: money(offer.price),
        merchant,
        addresses,
        sellable: offerSellable(offer, catalog.merchants) && spu.status === 'on_sale',
      }
    }
    case 'createOrder': {
      await ensureReady()
      const user = await getUser(customerId)
      const catalog = await loadCatalog()
      const spu = catalog.spus.find((s) => s.id === payload.spuId)
      const offer = catalog.offers.find((o) => o.id === payload.offerId)
      if (!spu || !offer) throw new Error('商品或报价不存在')
      let address
      try {
        address = unwrapDoc((await db.collection('addresses').doc(payload.addressId).get()).data)
      } catch (e) {
        address = null
      }
      if (!address || address.customerId !== customerId) throw new Error('请选择收货地址')
      if (spu.status !== 'on_sale') throw new Error('商品已下架，暂时无法下单')
      const merchant = catalog.merchants.find((m) => m.id === offer.merchantId)
      if (!merchant || merchant.status !== 'approved') throw new Error('商家资质异常，暂时无法下单')
      if (!offerSellable(offer, catalog.merchants)) throw new Error('报价已失效，请重新选择')
      const qty = Number(payload.qty)
      if (!qty || qty < 1) throw new Error('数量至少为 1')
      if (offer.stock < qty) throw new Error('库存仅剩 ' + offer.stock + ' 件')

      if (payload.clientToken) {
        const dup = await db.collection('orders').where({ clientToken: payload.clientToken }).limit(1).get()
        if (dup.data.length && dup.data[0].customerId === customerId) return decorateOrder(dup.data[0])
      }

      const at = nowIso()
      const order = {
        no: 'LM' + at.slice(0, 10).replace(/-/g, '') + String(Date.now()).slice(-6),
        customerId: customerId,
        customerName: user.name,
        merchantId: merchant.id,
        merchantName: merchant.brand,
        items: [
          {
            id: 'item-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
            spuId: spu.id,
            skuId: offer.skuId,
            offerId: offer.id,
            merchantId: merchant.id,
            merchantName: merchant.brand,
            title: spu.title,
            image: img(spu.images[0]),
            skuLabel: (spu.skus.find((s) => s.id === offer.skuId) || {}).label || '',
            unitPrice: offer.price,
            qty,
            reviewed: false,
          },
        ],
        amount: offer.price * qty,
        address: {
          receiver: address.receiver,
          phone: address.phone,
          region: address.region,
          detail: address.detail,
        },
        status: 'pending_payment',
        timeline: [{ at, status: 'created', text: '提交订单，成交快照已锁定，等待支付', operator: '顾客' }],
        ship: null,
        payment: null,
        payDeadline: new Date(Date.now() + PAY_TTL).toISOString(),
        cancelReason: null,
        createdAt: at,
        updatedAt: at,
        clientToken: payload.clientToken || '',
      }
      const added = await db.collection('orders').add({ data: order })
      await db.collection('offers').doc(offer.id).update({ data: { stock: _.inc(-qty) } })
      return decorateOrder(Object.assign({}, order, { _id: added._id }))
    }
    case 'listOrders': {
      await ensureReady()
      await applyOrderTimeouts()
      const list = await allDocs('orders', { customerId: customerId })
      return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(decorateOrder)
    }
    case 'getOrder': {
      await ensureReady()
      await applyOrderTimeouts()
      let order
      try {
        order = unwrapDoc((await db.collection('orders').doc(payload.id).get()).data)
      } catch (e) {
        order = null
      }
      if (!order) throw new Error('订单不存在')
      if (order.customerId !== customerId) throw new Error('无权查看该订单')
      const reviews = await allDocs('reviews', { orderId: order._id, customerId })
      const reviewViews = reviews.map((review) => Object.assign({}, review, {
        id: review._id || review.id,
        images: (review.images || []).map(img),
        videos: (review.videos || []).map(img),
        createdAtText: dateTime(review.createdAt),
        followUp: review.followUp ? Object.assign({}, review.followUp, {
          images: (review.followUp.images || []).map(img),
          videos: (review.followUp.videos || []).map(img),
          createdAtText: dateTime(review.followUp.createdAt),
        }) : null,
      }))
      return Object.assign({}, decorateOrder(order), { reviews: reviewViews })
    }
    case 'updateOrderAddress': {
      await ensureReady()
      let order
      try {
        order = unwrapDoc((await db.collection('orders').doc(payload.id).get()).data)
      } catch (e) {
        order = null
      }
      if (!order) throw new Error('订单不存在')
      if (order.customerId !== customerId) throw new Error('无权操作该订单')
      if (!['pending_payment', 'pending_confirm', 'pending_ship'].includes(order.status)) {
        throw new Error('订单已发货，不能修改收货地址')
      }
      let address
      try {
        address = unwrapDoc((await db.collection('addresses').doc(payload.addressId).get()).data)
      } catch (e) {
        address = null
      }
      if (!address || address.customerId !== customerId) throw new Error('请选择本人保存的收货地址')
      const at = nowIso()
      const nextAddress = { receiver: address.receiver, phone: address.phone, region: address.region, detail: address.detail }
      const timeline = (order.timeline || []).concat([{ at, status: order.status, text: '顾客修改收货地址', operator: '顾客' }])
      await db.collection('orders').doc(payload.id).update({ data: { address: _.set(nextAddress), updatedAt: at, timeline } })
      return decorateOrder(Object.assign({}, order, { address: nextAddress, updatedAt: at, timeline }))
    }
    case 'payOrder': {
      await ensureReady()
      let order
      try {
        order = unwrapDoc((await db.collection('orders').doc(payload.orderId).get()).data)
      } catch (e) {
        order = null
      }
      if (!order) throw new Error('订单不存在')
      if (order.customerId !== customerId) throw new Error('只能支付自己的订单')
      if (order.status !== 'pending_payment') throw new Error('当前订单状态不支持支付')
      if (order.payDeadline && new Date(order.payDeadline).getTime() < Date.now()) throw new Error('支付超时，订单已取消')
      const at = nowIso()
      const label =
        payload.method === 'wechat' ? '微信支付' : payload.method === 'alipay' ? '支付宝' : '银行卡'
      const payment = {
        method: payload.method,
        methodLabel: label,
        transactionId: 'PAY' + at.replace(/\D/g, '').slice(2, 14),
        amount: order.amount,
        paidAt: at,
        sandbox: true,
      }
      const timeline = order.timeline.concat([
        { at, status: 'paid', text: '支付成功，等待商家确认', operator: label },
        { at, status: 'pending_confirm', text: '商家将尽快确认订单', operator: '系统' },
      ])
      await db.collection('orders').doc(payload.orderId).update({
        data: { status: 'pending_confirm', payment: _.set(payment), payDeadline: null, updatedAt: at, timeline },
      })
      return decorateOrder(Object.assign({}, order, { status: 'pending_confirm', payment, payDeadline: null, updatedAt: at, timeline }))
    }
    case 'cancelOrder': {
      await ensureReady()
      let order
      try {
        order = unwrapDoc((await db.collection('orders').doc(payload.id).get()).data)
      } catch (e) {
        order = null
      }
      if (!order) throw new Error('订单不存在')
      if (order.customerId !== customerId) throw new Error('无权操作该订单')
      if (order.stockManaged) {
        const result = await orderWorkflow.change(payload.id, {
          actor: { id: customerId, name: '顾客' }, actorField: 'customerId', from: ['pending_confirm'],
          status: 'cancelled', action: '顾客取消订单', note: '顾客取消',
        })
        return decorateOrder(result.order)
      }
      if (order.status !== 'pending_payment' && order.status !== 'pending_confirm')
        throw new Error('商家已确认订单，如需取消请联系商家')
      for (const item of order.items) {
        try {
          await db.collection('offers').doc(item.offerId).update({ data: { stock: _.inc(item.qty) } })
        } catch (e) {
          /* 报价可能已删除，忽略 */
        }
      }
      const at = nowIso()
      const refund = order.payment ? '，支付款项按原路退回（模拟）' : ''
      const timeline = order.timeline.concat([
        { at, status: 'cancelled', text: '顾客取消' + refund + '，库存已释放', operator: '顾客' },
      ])
      const cancelReason = '顾客取消'
      await db.collection('orders').doc(payload.id).update({
        data: { status: 'cancelled', cancelReason, payDeadline: null, updatedAt: at, timeline },
      })
      return decorateOrder(Object.assign({}, order, { status: 'cancelled', cancelReason, payDeadline: null, updatedAt: at, timeline }))
    }
    case 'confirmReceipt': {
      await ensureReady()
      let order
      try {
        order = unwrapDoc((await db.collection('orders').doc(payload.id).get()).data)
      } catch (e) {
        order = null
      }
      if (!order) throw new Error('订单不存在')
      if (order.customerId !== customerId) throw new Error('无权操作该订单')
      if (order.stockManaged) {
        const result = await orderWorkflow.change(payload.id, {
          actor: { id: customerId, name: '顾客' }, actorField: 'customerId', from: ['shipped'],
          status: 'completed', action: '顾客确认收货', note: '顾客确认收货，订单完成',
        })
        return decorateOrder(result.order)
      }
      if (order.status !== 'shipped') throw new Error('当前订单状态不支持确认收货')
      const at = nowIso()
      const timeline = order.timeline.concat([
        { at, status: 'completed', text: '顾客确认收货，订单完成', operator: '顾客' },
      ])
      await db.collection('orders').doc(payload.id).update({ data: { status: 'completed', updatedAt: at, timeline } })
      return decorateOrder(Object.assign({}, order, { status: 'completed', updatedAt: at, timeline }))
    }
    case 'submitReview': {
      await ensureReady()
      const user = await getUser(customerId)
      let order
      try {
        order = unwrapDoc((await db.collection('orders').doc(payload.orderId).get()).data)
      } catch (e) {
        order = null
      }
      if (!order) throw new Error('订单不存在')
      if (order.customerId !== customerId) throw new Error('只能评价自己的订单')
      if (order.status !== 'completed') throw new Error('订单完成后才能评价')
      const item = order.items.find((i) => i.id === payload.orderItemId)
      if (!item) throw new Error('订单商品不存在')
      if (item.reviewed) throw new Error('该商品已评价过了')
      const rating = Number(payload.rating)
      if (!rating || rating < 1 || rating > 5) throw new Error('请选择 1–5 星评分')
      const content = (payload.content || '').trim()
      if (!content) throw new Error('不可空白评论')
      await db.collection('reviews').add({
        data: {
          orderId: order._id,
          orderItemId: item.id,
          spuId: item.spuId,
          customerId: customerId,
          customerName: user.name,
          rating,
          content,
          images: Array.isArray(payload.images) ? payload.images : [],
          videos: Array.isArray(payload.videos) ? payload.videos : [],
          createdAt: nowIso(),
          status: 'visible',
        },
      })
      const items = order.items.map((i) => (i.id === item.id ? Object.assign({}, i, { reviewed: true }) : i))
      await db.collection('orders').doc(order._id).update({ data: { items } })
      return { ok: true }
    }
    case 'followUpReview': {
      await ensureReady()
      let review = null
      try {
        review = unwrapDoc((await db.collection('reviews').doc(payload.reviewId).get()).data)
      } catch (e) {
        review = null
      }
      if (!review) throw new Error('评价不存在')
      if (review.customerId !== customerId) throw new Error('只能追评自己的评价')
      if (review.followUp) throw new Error('已经追评过了')
      const age = Date.now() - new Date(review.createdAt).getTime()
      if (!Number.isFinite(age) || age > 15 * 24 * 60 * 60 * 1000) throw new Error('超过 15 天，不能追评')
      const content = String(payload.content || '').trim()
      if (!content) throw new Error('不可空白评论')
      const followUp = {
        content,
        images: Array.isArray(payload.images) ? payload.images : [],
        videos: Array.isArray(payload.videos) ? payload.videos : [],
        createdAt: nowIso(),
      }
      await db.collection('reviews').doc(payload.reviewId).update({ data: { followUp: _.set(followUp) } })
      return Object.assign({ id: payload.reviewId }, review, { followUp })
    }
    case 'addresses': {
      await ensureReady()
      return loadAddresses(customerId)
    }
    case 'saveAddress': {
      await ensureReady()
      const input = payload || {}
      if (!input.receiver || !String(input.receiver).trim()) throw new Error('请填写收货人')
      if (!/^1[3-9]\d{9}$/.test(String(input.phone || '').replace(/\s/g, ''))) throw new Error('手机号格式不正确')
      if (!input.region || !String(input.region).trim()) throw new Error('请填写所在地区')
      if (!input.detail || !String(input.detail).trim()) throw new Error('请填写详细地址')
      const list = await allDocs('addresses', { customerId: customerId })
      if (input.id) {
        let target
        try {
          target = unwrapDoc((await db.collection('addresses').doc(input.id).get()).data)
        } catch (e) {
          target = null
        }
        if (!target || target.customerId !== customerId) throw new Error('只能修改本人的地址')
        if (input.isDefault) {
          await db.collection('addresses').where({ customerId: customerId }).update({ data: { isDefault: false } })
        }
        const data = {
          receiver: input.receiver,
          phone: input.phone,
          region: input.region,
          detail: input.detail,
          isDefault: input.isDefault ? true : target.isDefault,
        }
        await db.collection('addresses').doc(input.id).update({ data })
        return Object.assign({}, target, data, { id: input.id })
      }
      const isDefault = list.length === 0 || !!input.isDefault
      if (isDefault) {
        await db.collection('addresses').where({ customerId: customerId }).update({ data: { isDefault: false } })
      }
      const doc = {
        customerId: customerId,
        receiver: input.receiver,
        phone: input.phone,
        region: input.region,
        detail: input.detail,
        isDefault,
      }
      const added = await db.collection('addresses').add({ data: doc })
      return Object.assign({}, doc, { id: added._id })
    }
    case 'removeAddress': {
      await ensureReady()
      let target
      try {
        target = unwrapDoc((await db.collection('addresses').doc(payload.id).get()).data)
      } catch (e) {
        target = null
      }
      if (!target || target.customerId !== customerId) throw new Error('只能删除本人的地址')
      await db.collection('addresses').doc(payload.id).remove()
      return { ok: true }
    }
    case 'licenseImage': {
      const fileID = String(payload.fileID || '')
      if (fileID.indexOf('cloud://') !== 0) throw new Error('图片地址不正确')
      const downloaded = await cloud.downloadFile({ fileID })
      if (!downloaded || !downloaded.fileContent) throw new Error('图片读取失败')
      return {
        ok: true,
        data: {
          base64: downloaded.fileContent.toString('base64'),
          mime: 'image/jpeg',
        },
      }
    }
    case 'productCode': {
      const id = String(payload.id || '')
      if (!/^[a-zA-Z0-9-]+$/.test(id)) throw new Error('商品参数错误')
      const envVersion = ['release', 'trial', 'develop'].indexOf(payload.envVersion) >= 0 ? payload.envVersion : 'trial'
      const code = await cloud.openapi.wxacode.getUnlimited({
        scene: 'id=' + id,
        page: 'pages/product/product',
        checkPath: false,
        envVersion,
        width: 320,
      })
      if (!code || !code.buffer) throw new Error('小程序码生成失败')
      const uploaded = await cloud.uploadFile({
        cloudPath: 'product-codes/' + id + '-' + envVersion + '.png',
        fileContent: code.buffer,
      })
      const urls = await cloud.getTempFileURL({ fileList: [uploaded.fileID] })
      const url = urls && urls.fileList && urls.fileList[0] && urls.fileList[0].tempFileURL
      if (!url) throw new Error('小程序码地址获取失败')
      return { ok: true, data: { fileID: uploaded.fileID, url } }
    }
    case 'submitImageSearch': {
      const owner = openid || (token && `merchant-${(await requireMerchant(token)).id}`)
      if (!owner) throw new Error('请从微信小程序提交图搜')
      const { base64 } = decodeImage(payload.imageBase64)
      const id = 'img-' + crypto.randomBytes(16).toString('hex')
      await db.collection('image_jobs').doc(id).set({
        data: { id, owner, imageBase64: base64, status: 'pending', createdAt: Date.now() },
      })
      return { id }
    }
    case 'imageSearchResult': {
      const id = String(payload.id || '')
      if (!/^img-[a-f0-9]{32}$/.test(id)) throw new Error('图搜任务不存在，请重新提交')
      const owner = openid || (token && `merchant-${(await requireMerchant(token)).id}`)
      const job = await readDocument(orderDb, 'image_jobs', id)
      if (!owner || !job || job.owner !== owner) throw new Error('图搜任务不存在，请重新提交')
      if (['pending', 'processing'].includes(job.status) && Date.now() - job.createdAt >= MAX_JOB_AGE_MS) {
        await orderDb.runTransaction(async (tx) => {
          const current = await readDocument(tx, 'image_jobs', id)
          if (current && ['pending', 'processing'].includes(current.status)) {
            await setDocument(tx, 'image_jobs', id, { ...current, status: 'error', message: '图搜任务已过期，请重新提交', imageBase64: '', finishedAt: Date.now() }, true)
          }
        })
        return { status: 'error', message: '图搜任务已过期，请重新提交' }
      }
      return {
        status: job.status,
        results: job.results || [],
        hit: !!job.hit,
        threshold: job.threshold || 0,
        modelVersion: job.modelVersion || '',
        message: job.message || '',
      }
    }
    case 'imageSearch': {
      let imageBuffer = null
      if (payload.imageBase64) {
        imageBuffer = Buffer.from(String(payload.imageBase64), 'base64')
      } else {
        if (!payload.fileID || String(payload.fileID).indexOf('cloud://') !== 0) throw new Error('请先上传图片')
        const downloaded = await cloud.downloadFile({ fileID: payload.fileID })
        if (!downloaded || !downloaded.fileContent) throw new Error('图片读取失败')
        imageBuffer = downloaded.fileContent
      }
      if (!imageBuffer || !imageBuffer.length) throw new Error('图片读取失败')
      const data = await postImageToSearch(imageBuffer, payload.category, payload.topK)
      const results = (data.results || []).map((item) => Object.assign({}, item, {
        mainImage: item.mainImage && item.mainImage.indexOf('/') === 0 ? IMAGE_SEARCH_BASE + item.mainImage : item.mainImage,
      }))
      return { hit: data.hit, threshold: data.threshold, modelVersion: data.modelVersion, results }
    }
    case 'imageCandidates': {
      const catalog = await loadCatalog()
      const profitRate = await currentProfitRate()
      return catalog.spus
        .map((s) => buildCard(s, catalog.offers, catalog.merchants, profitRate))
        .filter(Boolean)
        .map((c) => ({
          name: c.imageName,
          spuId: c.id,
          title: c.title,
          image: c.image,
          minPriceText: c.platformPriceText || c.minPriceText,
          platformPriceText: c.platformPriceText,
          skuCount: c.skuCount,
          space: c.space,
          style: c.style,
        }))
    }
    case 'resetMine': {
      await ensureReady()
      await db.collection('orders').where({ customerId: customerId }).remove()
      await db.collection('addresses').where({ customerId: customerId }).remove()
      await db.collection('reviews').where({ customerId: customerId }).remove()
      return { ok: true }
    }

    case 'sendSmsCode': {
      const phone = String(payload.phone || '').trim()
      if (!/^1[3-9]\d{9}$/.test(phone)) throw new Error('手机号格式不正确')
      const docId = 'sms-' + phone
      let previous = null
      try {
        const res = await db.collection('sms_codes').doc(docId).get()
        previous = res.data
      } catch (e) {
        previous = null
      }
      if (previous && previous.lastSentAt && Date.now() - previous.lastSentAt < 60 * 1000) {
        throw new Error('验证码发送太频繁，请 60 秒后再试')
      }
      const aliyun = aliyunSmsConfig()
      if (aliyun.accessKeyId && aliyun.accessKeySecret) {
        await sendAliyunSmsCode(phone)
        return { ok: true, expiresIn: 300, provider: 'aliyun' }
      }
      const code = String(Math.floor(100000 + Math.random() * 900000))
      await sendTencentSms(phone, code)
      await ensureSmsCollection()
      const now = Date.now()
      await db.collection('sms_codes').doc(docId).set({
        data: { phone, code, createdAt: nowIso(), lastSentAt: now, expiresAt: now + 5 * 60 * 1000 },
      })
      return { ok: true, expiresIn: 300 }
    }
    case 'merchantRegister': {
      const phone = String(payload.phone || '').trim()
      const password = String(payload.password || '')
      const code = String(payload.code || '').trim()
      if (!/^1[3-9]\d{9}$/.test(phone)) throw new Error('手机号格式不正确')
      if (password.length < 8) throw new Error('密码至少 8 位')
      const aliyun = aliyunSmsConfig()
      if (aliyun.accessKeyId && aliyun.accessKeySecret) {
        const verified = await checkAliyunSmsCode(phone, code)
        if (!verified) throw new Error('验证码错误')
      } else {
        let codeRecord = null
        try {
          const res = await db.collection('sms_codes').doc('sms-' + phone).get()
          codeRecord = res.data
        } catch (e) {
          codeRecord = null
        }
        if (!codeRecord || codeRecord.code !== code || Number(codeRecord.expiresAt) < Date.now()) {
          throw new Error('验证码错误')
        }
      }
      const merchants = await allDocs('merchants')
      if (merchants.some((m) => m.contactPhone === phone)) throw new Error('该手机号已注册商家')
      const merchantId = 'm-' + Date.now().toString(36)
      const at = nowIso()
      const merchant = {
        id: merchantId,
        brand: '待完善商家',
        shopName: '',
        contactName: '',
        contactPhone: phone,
        legalPerson: '',
        address: '',
        licenseNo: '',
        licenseImage: 'business-license',
        categories: [],
        status: 'pending',
        submittedAt: at,
        reviewedAt: null,
        reviewNote: null,
        history: [{ at, action: 'submit', operator: '商家注册', note: '商家注册，待完善资质' }],
      }
      await db.collection('sms_codes').doc('sms-' + phone).remove().catch(() => {})
      await db.collection('merchants').doc(merchantId).set({ data: merchant })
      const userId = 'phone-' + phone
      await db.collection('users').doc(userId).set({
        data: { id: userId, name: '商家' + phone.slice(-4), phone, role: 'merchant', merchantId, password, createdAt: at },
      })
      const newToken = 'mt-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10)
      await db.collection('merchant_sessions').doc(newToken).set({
        data: { merchantId, createdAt: at, expiresAt: Date.now() + 30 * 24 * 3600 * 1000 },
      })
      return { token: newToken, merchantId, merchantName: merchant.brand, contactName: merchant.contactName, status: 'pending' }
    }
    case 'merchantResetPassword': {
      const phone = String(payload.phone || '').trim()
      const password = String(payload.password || '')
      const code = String(payload.code || '').trim()
      if (!/^1[3-9]\d{9}$/.test(phone)) throw new Error('手机号格式不正确')
      if (password.length < 8) throw new Error('密码至少 8 位')
      await verifyCustomerSmsCode(phone, code)
      const merchants = await allDocs('merchants')
      const merchant = merchants.find((m) => m.contactPhone === phone)
      if (!merchant) throw new Error('该手机号尚未注册商家')
      const userId = 'phone-' + phone
      let user = null
      try {
        user = unwrapDoc((await db.collection('users').doc(userId).get()).data)
      } catch (e) {
        user = null
      }
      if (user && user.role !== 'merchant') throw new Error('商家账号不存在')
      if (!user) {
        await db.collection('users').doc(userId).set({
          data: {
            id: userId,
            name: '商家' + phone.slice(-4),
            phone,
            role: 'merchant',
            merchantId: merchant.id,
            password,
            createdAt: nowIso(),
          },
        })
      } else {
        await db.collection('users').doc(userId).update({ data: { password } })
      }
      return { ok: true }
    }
    case 'merchantLogin': {
      const phone = String(payload.phone || '').trim()
      const password = String(payload.password || '')
      const merchants = await allDocs('merchants')
      const merchant = merchants.find((m) => m.contactPhone === phone)
      let user = null
      try {
        user = unwrapDoc((await db.collection('users').doc('phone-' + phone).get()).data)
      } catch (e) {
        user = null
      }
      const expected = user && user.password ? user.password : MERCHANT_PASSWORDS[phone]
      if (!merchant || !expected || expected !== password) throw new Error('手机号或密码不正确')
      if (merchant.blacklisted) throw new Error('商家已被平台拉黑，不能登录')
      const newToken = 'mt-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10)
      await db.collection('merchant_sessions').doc(newToken).set({
        data: {
          merchantId: merchant.id,
          createdAt: nowIso(),
          expiresAt: Date.now() + 30 * 24 * 3600 * 1000,
        },
      })
      return {
        token: newToken,
        merchantId: merchant.id,
        merchantName: merchant.profileName || merchant.brand,
        profileName: merchant.profileName || '',
        avatar: merchant.avatar || '',
        contactName: merchant.contactName,
        status: merchant.status,
      }
    }
    case 'merchantLogout': {
      if (token) {
        try {
          await db.collection('merchant_sessions').doc(token).remove()
        } catch (e) {
          /* ignore */
        }
      }
      return { ok: true }
    }
    case 'merchantDashboard': {
      const merchant = await requireMerchant(token)
      const [spus, offers, orders] = await Promise.all([allDocs('spus'), allDocs('offers'), allDocs('orders')])
      const mineSpus = spus.filter((s) => s.merchantId === merchant.id)
      const mineOffers = offers.filter((o) => o.merchantId === merchant.id)
      const mineOrders = orders.filter((o) => o.merchantId === merchant.id)
      const paid = mineOrders.filter((o) => o.payment && o.status !== 'cancelled')
      return {
        merchant: {
          id: merchant.id,
          brand: merchant.brand,
          contactName: merchant.contactName,
          status: merchant.status,
        },
        stats: {
          products: mineSpus.length,
          onSale: mineSpus.filter((s) => s.status === 'on_sale').length,
          offersActive: mineOffers.filter((o) => o.status === 'active').length,
          offersPending: mineOffers.filter((o) => o.status === 'pending').length,
          orders: mineOrders.length,
          pendingConfirm: mineOrders.filter((o) => o.status === 'pending_confirm').length,
          pendingShip: mineOrders.filter((o) => o.status === 'pending_ship').length,
          revenue: paid.reduce((sum, o) => sum + o.amount, 0),
        },
        recentOrders: mineOrders
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .slice(0, 4)
          .map(decorateOrder),
      }
    }
    case 'merchantUpdateProfile': {
      const merchant = await requireMerchant(token, true)
      const name = String(payload.name || '').trim()
      const avatar = String(payload.avatar || '').trim()
      if (name && (name.length < 2 || name.length > 20)) throw new Error('商家名称需要 2–20 个字')
      if (avatar && avatar.indexOf('cloud://') !== 0) throw new Error('头像地址不正确')
      const data = { updatedAt: nowIso() }
      if (name) data.profileName = name
      if (avatar) data.avatar = avatar
      if (!name && !avatar) throw new Error('没有需要保存的修改')
      await db.collection('merchants').doc(merchant.id).update({ data })
      return {
        id: merchant.id,
        profileName: name || merchant.profileName || '',
        avatar: avatar || merchant.avatar || '',
      }
    }
    case 'merchantQualification': {
      const merchant = await requireMerchant(token, true)
      return merchant
    }
    case 'merchantProducts': {
      const merchant = await requireMerchant(token)
      const [spus, offers] = await Promise.all([allDocs('spus'), allDocs('offers')])
      return spus
        .filter((s) => s.merchantId === merchant.id)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map((spu) => {
          const list = offers.filter((o) => o.spuId === spu.id && o.merchantId === merchant.id)
          const active = list.filter((o) => o.status === 'active')
          return {
            id: spu.id,
            title: spu.title,
            subtitle: spu.subtitle,
            image: img(spu.images[0]),
            status: spu.status,
            skuCount: spu.skus.length,
            offerCount: list.length,
            activeOffers: active.length,
            minPriceText: active.length ? money(Math.min.apply(null, active.map((o) => o.price))) : '—',
            updatedAtText: dateTime(spu.updatedAt),
          }
        })
    }
    case 'merchantProductDetail': {
      const merchant = await requireMerchant(token)
      const [spus, offers, reviews] = await Promise.all([allDocs('spus'), allDocs('offers'), allDocs('reviews', { spuId: payload.id })])
      const spu = spus.find((s) => s.id === payload.id && s.merchantId === merchant.id)
      if (!spu) throw new Error('商品不存在或不属于当前商家')
      return {
        spu: Object.assign({}, spu, { imageUrls: await resolveImages(spu.images) }),
        reviews: reviews
          .filter((r) => r.status !== 'hidden')
          .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
          .map((r) => Object.assign({}, r, { dateText: dateOnly(r.createdAt) })),
        skus: spu.skus.map((sku) => ({
          sku,
          offers: offers
            .filter((o) => o.spuId === spu.id && o.skuId === sku.id && o.merchantId === merchant.id)
            .map((o) => ({
              id: o.id,
              priceText: money(o.price),
              stock: o.stock,
              unit: o.unit || '件',
              status: o.status,
              validToText: dateOnly(o.validTo),
            })),
        })),
      }
    }
    case 'merchantOffers': {
      const merchant = await requireMerchant(token)
      const [spus, offers] = await Promise.all([allDocs('spus'), allDocs('offers')])
      return offers
        .filter((o) => o.merchantId === merchant.id)
        .map((o) => {
          const spu = spus.find((s) => s.id === o.spuId) || {}
          const sku = (spu.skus || []).find((s) => s.id === o.skuId) || {}
          return {
            id: o.id,
            spuId: o.spuId,
            title: spu.title || '商品已删除',
            skuLabel: sku.label || '—',
            priceText: money(o.price),
            stock: o.stock,
            unit: o.unit || '件',
            status: o.status,
            note: o.note || '',
            reviewNote: o.reviewNote || '',
            image: o.image || '',
            validToText: dateOnly(o.validTo),
          }
        })
        .sort((a, b) => {
          const rank = { pending: 0, draft: 1, rejected: 2, active: 3, expired: 4 }
          return (rank[a.status] || 9) - (rank[b.status] || 9)
        })
    }
    case 'merchantOrders': {
      const merchant = await requireMerchant(token)
      await applyOrderTimeouts()
      const orders = await allDocs('orders', { merchantId: merchant.id })
      return orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(decorateOrder)
    }
    case 'merchantReviews': {
      const merchant = await requireMerchant(token)
      const [spus, reviews] = await Promise.all([allDocs('spus'), allDocs('reviews')])
      const own = spus.filter((s) => s.merchantId === merchant.id)
      const byId = {}
      own.forEach((s) => { byId[s.id] = s })
      return reviews
        .filter((r) => byId[r.spuId] && r.status !== 'hidden')
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
        .map((r) => Object.assign({}, r, { spuTitle: byId[r.spuId].title }))
    }
    case 'merchantReplyReview': {
      const merchant = await requireMerchant(token)
      const id = String(payload.id || payload.reviewId || '')
      if (!id) throw new Error('缺少评价编号')
      let review = null
      try {
        review = unwrapDoc((await db.collection('reviews').doc(id).get()).data)
      } catch (e) {
        review = null
      }
      if (!review) throw new Error('评价不存在')
      const spus = await allDocs('spus')
      const spu = spus.find((s) => s.id === review.spuId && s.merchantId === merchant.id)
      if (!spu) throw new Error('无权回复该评价')
      const reply = String(payload.reply || '').trim()
      if (!reply) throw new Error('请填写回复内容')
      if (reply.length > 300) throw new Error('回复内容最多 300 字')
      await db.collection('reviews').doc(id).update({
        data: { reply, replyAt: nowIso(), replyBy: merchant.id },
      })
      return { id, reply }
    }
    case 'merchantOrderDetail': {
      const merchant = await requireMerchant(token)
      await applyOrderTimeouts()
      let order
      try {
        order = unwrapDoc((await db.collection('orders').doc(payload.id).get()).data)
      } catch (e) {
        order = null
      }
      if (!order) throw new Error('订单不存在')
      if (order.merchantId !== merchant.id) throw new Error('无权查看该订单')
      return decorateOrder(order)
    }
    case 'merchantConfirmOrder': {
      const merchant = await requireMerchant(token)
      let order
      try {
        order = unwrapDoc((await db.collection('orders').doc(payload.id).get()).data)
      } catch (e) {
        order = null
      }
      if (!order) throw new Error('订单不存在')
      if (order.merchantId !== merchant.id) throw new Error('无权操作该订单')
      if (order.stockManaged) {
        const result = await orderWorkflow.change(payload.id, {
          actor: merchant, actorField: 'merchantId', from: ['pending_confirm'], status: 'pending_ship',
          action: '商家确认订单', note: '商家已确认订单，准备发货',
        })
        return decorateOrder(result.order)
      }
      if (order.status !== 'pending_confirm') throw new Error('只有待确认订单可以确认')
      const at = nowIso()
      const timeline = order.timeline.concat([
        { at, status: 'pending_ship', text: '商家已确认订单，准备发货', operator: merchant.brand },
      ])
      await db.collection('orders').doc(payload.id).update({
        data: { status: 'pending_ship', updatedAt: at, timeline },
      })
      await writeAudit(merchant, '商家确认订单', 'order', order._id || order.id, order.no, order.status, 'pending_ship', '')
      return decorateOrder(Object.assign({}, order, { status: 'pending_ship', updatedAt: at, timeline }))
    }
    case 'merchantRejectOrder': {
      const merchant = await requireMerchant(token)
      const reason = String(payload.reason || '').trim()
      if (!reason) throw new Error('请填写拒绝原因')
      let order
      try {
        order = unwrapDoc((await db.collection('orders').doc(payload.id).get()).data)
      } catch (e) {
        order = null
      }
      if (!order) throw new Error('订单不存在')
      if (order.merchantId !== merchant.id) throw new Error('无权操作该订单')
      if (order.stockManaged) {
        const result = await orderWorkflow.change(payload.id, {
          actor: merchant, actorField: 'merchantId', from: ['pending_confirm'], status: 'cancelled',
          action: '商家拒绝订单', note: `商家拒绝：${reason}`,
        })
        return decorateOrder(result.order)
      }
      if (order.status !== 'pending_confirm') throw new Error('只有待确认订单可以拒绝')
      for (const item of order.items) {
        try {
          await db.collection('offers').doc(item.offerId).update({ data: { stock: _.inc(item.qty) } })
        } catch (e) {
          /* ignore */
        }
      }
      const at = nowIso()
      const cancelReason = '商家拒绝：' + reason
      const timeline = order.timeline.concat([
        { at, status: 'cancelled', text: cancelReason + '，库存已释放，支付款项按原路退回（模拟）', operator: merchant.brand },
      ])
      await db.collection('orders').doc(payload.id).update({
        data: { status: 'cancelled', cancelReason, updatedAt: at, timeline },
      })
      await writeAudit(merchant, '商家拒绝订单', 'order', order._id || order.id, order.no, order.status, 'cancelled', reason)
      return decorateOrder(Object.assign({}, order, { status: 'cancelled', cancelReason, updatedAt: at, timeline }))
    }
    case 'merchantShipOrder': {
      const merchant = await requireMerchant(token)
      const carrier = String(payload.carrier || '').trim()
      const trackingNo = String(payload.trackingNo || '').trim()
      if (!carrier || !trackingNo) throw new Error('请填写物流公司与运单号')
      let order
      try {
        order = unwrapDoc((await db.collection('orders').doc(payload.id).get()).data)
      } catch (e) {
        order = null
      }
      if (!order) throw new Error('订单不存在')
      if (order.merchantId !== merchant.id) throw new Error('无权操作该订单')
      if (order.stockManaged) {
        const result = await orderWorkflow.change(payload.id, {
          actor: merchant, actorField: 'merchantId', from: ['pending_ship'], status: 'shipped',
          action: '商家发货', note: `商家已发货：${carrier} ${trackingNo}`,
          ship: { carrier, trackingNo, voucher: payload.voucher || '商家小程序发货' },
        })
        return decorateOrder(result.order)
      }
      if (order.status !== 'pending_ship') throw new Error('只有待发货订单可以发货')
      const at = nowIso()
      const ship = { carrier, trackingNo, voucher: payload.voucher || '商家小程序发货', shippedAt: at }
      const timeline = order.timeline.concat([
        { at, status: 'shipped', text: '商家已发货：' + carrier + ' ' + trackingNo, operator: merchant.brand },
      ])
      await db.collection('orders').doc(payload.id).update({
        data: { status: 'shipped', ship: _.set(ship), updatedAt: at, timeline },
      })
      await writeAudit(merchant, '商家发货', 'order', order._id || order.id, order.no, order.status, 'shipped', carrier + ' ' + trackingNo)
      return decorateOrder(Object.assign({}, order, { status: 'shipped', ship, updatedAt: at, timeline }))
    }

    case 'merchantSaveProduct': {
      const merchant = await requireMerchant(token)
      const input = payload || {}
      const title = String(input.title || '').trim()
      if (!title) throw new Error('请填写商品名称')
      const serviceWechatId = String(input.serviceWechatId || '').trim()
      const id = input.id ? String(input.id) : 'spu-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
      let existing = null
      try {
        existing = unwrapDoc((await db.collection('spus').doc(id).get()).data)
      } catch (e) {
        existing = null
      }
      if (existing && existing.merchantId !== merchant.id) throw new Error('无权编辑该商品')
      const skus = (Array.isArray(input.skus) ? input.skus : [])
        .map((sku, index) => ({
          id: String(sku.id || id + '-sku-' + (index + 1)),
          spuId: id,
          label: String(sku.label || '').trim() || '规格 ' + (index + 1),
          spec: {
            power: String((sku.spec && sku.spec.power) || '').trim(),
            color: String((sku.spec && sku.spec.color) || '').trim(),
            colorTemp: String((sku.spec && sku.spec.colorTemp) || '').trim(),
            size: String((sku.spec && sku.spec.size) || '').trim(),
            material: String((sku.spec && sku.spec.material) || '').trim(),
          },
          image: String(sku.image || '').trim(),
        }))
      if (!skus.length) throw new Error('至少保留一个 SKU')
      const images = Array.isArray(input.images) && input.images.length
        ? input.images.map((x) => String(x)).filter(Boolean)
        : existing && existing.images && existing.images.length
          ? existing.images
          : ['/assets/products/pendant-cone.jpg']
      const requestedStatus = ['on_sale', 'off_sale', 'off_shelf', 'draft'].indexOf(input.status) >= 0
        ? (input.status === 'off_shelf' ? 'off_sale' : input.status)
        : existing
          ? existing.status
          : 'pending'
      const status = !existing || ['pending', 'draft', 'rejected'].includes(existing.status)
        ? (existing && requestedStatus === 'draft' ? 'draft' : 'pending')
        : requestedStatus
      const data = {
        id,
        merchantId: merchant.id,
        title,
        subtitle: String(input.subtitle || '').trim(),
        brand: String(input.brand || merchant.brand || '').trim(),
        serviceWechatId: serviceWechatId || (existing && existing.serviceWechatId) || '',
        serviceQrImage: String(input.serviceQrImage || (existing && existing.serviceQrImage) || '').trim(),
        categoryId: String(input.categoryId || 'pendant'),
        space: String(input.space || '客厅'),
        style: String(input.style || '现代简约'),
        images,
        description: String(input.description || '').trim(),
        features: Array.isArray(input.features)
          ? input.features.map((x) => String(x).trim()).filter(Boolean)
          : [],
        skus,
        status,
        reviewNote: existing ? existing.reviewNote || null : null,
        createdAt: existing ? existing.createdAt : nowIso(),
        updatedAt: nowIso(),
        sales: existing ? existing.sales || 0 : 0,
      }
      await db.collection('spus').doc(id).set({ data })
      return Object.assign({ id }, data)
    }
    case 'merchantOfferDetail': {
      const merchant = await requireMerchant(token)
      const offer = (await db.collection('offers').doc(String(payload.id)).get()).data
      if (!offer || offer.merchantId !== merchant.id) throw new Error('无权查看该报价')
      const spu = unwrapDoc((await db.collection('spus').doc(offer.spuId).get()).data)
      const sku = spu && (spu.skus || []).find((x) => x.id === offer.skuId)
      return { offer, spu, sku }
    }
    case 'merchantSaveOffer': {
      const merchant = await requireMerchant(token)
      const input = payload || {}
      const spuId = String(input.spuId || '')
      const skuId = String(input.skuId || '')
      const spu = unwrapDoc((await db.collection('spus').doc(spuId).get()).data)
      if (!spu || (spu.merchantId !== merchant.id && (spu.status !== 'on_sale' || spu.recycled))) throw new Error('该商品暂不可报价')
      const sku = (spu.skus || []).find((x) => x.id === skuId)
      if (!sku) throw new Error('SKU 不存在')
      const price = Number(input.price)
      const stock = Number(input.stock)
      if (!Number.isFinite(price) || price <= 0) throw new Error('请填写有效价格')
      if (!Number.isSafeInteger(stock) || stock < 0) throw new Error('库存应为非负整数')
      const id = input.id ? String(input.id) : 'offer-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
      return orderDb.runTransaction(async (tx) => {
        const existing = await readDocument(tx, 'offers', id)
        if (input.id && (!existing || existing.merchantId !== merchant.id)) throw new Error('无权编辑该报价')
        let nextStock = stock
        if (existing) {
          if (stock === input.expectedStock) nextStock = existing.stock
          else if (existing.stock !== stock && existing.stock !== input.expectedStock) {
            throw new Error('库存已变化，请重新打开报价再调整库存')
          }
          if (existing.openOrderCount && (existing.spuId !== spuId || existing.skuId !== skuId || existing.stock !== nextStock)) {
            throw new Error('该报价有待履约订单，暂不能修改规格或库存')
          }
        }
        const requested = ['active', 'pending_review', 'paused'].includes(input.status) ? input.status : (existing?.status || 'pending_review')
        const status = requested === 'paused' ? 'paused' : 'pending_review'
        const data = {
          id,
          spuId,
          skuId,
          merchantId: merchant.id,
          price,
          stock: nextStock,
          unit: ['件', '个'].includes(input.unit) ? input.unit : existing?.unit || '件',
          serviceWechatId: String(input.serviceWechatId !== undefined ? input.serviceWechatId : existing?.serviceWechatId || '').trim(),
          serviceQrImage: String(input.serviceQrImage !== undefined ? input.serviceQrImage : existing?.serviceQrImage || '').trim(),
          validFrom: String(input.validFrom || new Date().toISOString().slice(0, 10)),
          validTo: String(input.validTo || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)),
          status,
          note: String(input.note || existing?.note || ''),
          image: String(input.image || existing?.image || ''),
          reviewNote: status === 'pending_review' ? null : existing?.reviewNote || null,
          submittedAt: status === 'pending_review' ? nowIso() : existing?.submittedAt || null,
          reviewedAt: status === 'pending_review' ? null : existing?.reviewedAt || null,
        }
        if (existing?.openOrderCount !== undefined) data.openOrderCount = existing.openOrderCount
        await setDocument(tx, 'offers', id, data, true)
        return data
      })
    }
    case 'merchantDeleteOffer': {
      const merchant = await requireMerchant(token)
      const id = String(payload.id || '')
      return orderDb.runTransaction(async (tx) => {
        const offer = await readDocument(tx, 'offers', id)
        if (!offer || offer.merchantId !== merchant.id) throw new Error('无权删除该报价')
        await setDocument(tx, 'offers', id, { ...offer, status: 'expired', deletedAt: nowIso() }, true)
        return { id, status: 'expired' }
      })
    }
    case 'merchantSaveQualification': {
      const merchant = await requireMerchant(token, true)
      const input = payload || {}
      const shopName = String(input.shopName || input.brand || merchant.shopName || merchant.brand || '').trim()
      const legalPerson = String(input.legalPerson || input.contactName || merchant.legalPerson || merchant.contactName || '').trim()
      const contactPhone = String(input.contactPhone || merchant.contactPhone || '').trim()
      if (!shopName || !legalPerson || !contactPhone) throw new Error('请填写店铺名称、法人和联系电话')
      const at = nowIso()
      const data = {
        brand: shopName,
        shopName,
        contactName: legalPerson,
        contactPhone,
        licenseNo: String(input.licenseNo || '').trim(),
        licenseImage: String(input.licenseImage || 'business-license').trim(),
        legalPerson,
        address: String(input.address || '').trim(),
        categories: Array.isArray(input.categories) ? input.categories : merchant.categories || [],
        status: 'pending',
        submittedAt: at,
        reviewedAt: null,
        reviewNote: null,
        history: (merchant.history || []).concat({
          at,
          action: 'submit',
          operator: '商家 · ' + legalPerson,
          note: merchant.status === 'rejected' ? '资质被驳回后修改并重新提交' : '修改资质后重新提交审核',
        }),
        updatedAt: at,
      }
      await db.collection('merchants').doc(merchant.id).update({ data })
      return Object.assign({}, merchant, data)
    }

    case 'webPullOne': {
      const name = String(payload.collection || '')
      const allowed = ['users', 'categories', 'merchants', 'spus', 'offers', 'orders', 'reviews', 'addresses']
      if (allowed.indexOf(name) < 0) throw new Error('不允许读取该集合')
      return await allDocs(name)
    }
    case 'webPush': {
      const name = String(payload.collection || '')
      const allowed = ['users', 'categories', 'merchants', 'spus', 'reviews', 'addresses']
      if (allowed.indexOf(name) < 0) throw new Error('不允许同步该集合')
      const docs = Array.isArray(payload.docs) ? payload.docs : []
      for (const doc of docs) {
        const id = String(doc.id || doc._id || '')
        if (!id) continue
        const data = Object.assign({}, doc)
        delete data._id
        await db.collection(name).doc(id).set({ data })
      }
      return { collection: name, count: docs.length }
    }
    default:
      throw new Error('未知操作：' + action)
  }
}

exports.main = async (event) => {
  let OPENID = ''
  let imageOpenid = ''
  try {
    const context = cloud.getWXContext() || {}
    OPENID = context.OPENID || ''
    imageOpenid = context.FROM_OPENID || OPENID
  } catch (e) {
    OPENID = ''
  }
  const action = event && event.action
  try {
    const openid = ['submitImageSearch', 'imageSearchResult'].includes(action) ? imageOpenid : OPENID
    const data = await handle(action, (event && event.payload) || {}, openid, event && event.customerPhone, event && event.token)
    return { ok: true, data }
  } catch (e) {
    return { ok: false, code: e.code || 'ERROR', message: e.message || '云函数执行失败' }
  }
}
