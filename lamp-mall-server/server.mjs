import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import tcb from '@cloudbase/node-sdk'
import fs from 'node:fs'
import path from 'node:path'
import qrcode from 'qrcode'
import { adminOrdersRouter } from './admin-orders.mjs'
import { createImageSearch, createImageWorker } from './image-search.mjs'
import workflow from '../lamp-mall-miniprogram/cloudfunctions/mall/order-workflow.js'

const { readDocument, setDocument } = workflow

const ENSEMBLE_MAP = JSON.parse(fs.readFileSync(new URL('./friend2-map.json', import.meta.url), 'utf8'))
const PORT = Number(process.env.PORT || 8000)
const ENV_ID = process.env.CLOUDBASE_ENV || 'cloud1-d2gcyqijw756569b5'
const SEARCH_API_BASE = (process.env.SEARCH_API_BASE || '').replace(/\/$/, '')
const COLLECTIONS = [
  'users',
  'categories',
  'merchants',
  'spus',
  'offers',
  'orders',
  'reviews',
  'addresses',
  'auditLogs',
  'settings',
]

if (!process.env.CLOUDBASE_APIKEY) {
  console.error('缺少 CLOUDBASE_APIKEY，请写在 lamp-mall-server/.env')
  process.exit(1)
}

const app = tcb.init({ env: ENV_ID, accessKey: process.env.CLOUDBASE_APIKEY })
const db = app.database()
const searchImage = createImageSearch(SEARCH_API_BASE, ENSEMBLE_MAP)
const pollImageJobs = createImageWorker(db, searchImage)

const server = express()
server.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true)
      if (/^http:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+):\d+$/.test(origin)) {
        return cb(null, true)
      }
      cb(null, false)
    },
  }),
)
server.use(express.json({ limit: '30mb' }))
server.use('/api/admin/orders', adminOrdersRouter(db, allDocs))

async function allDocs(name) {
  const out = []
  let skip = 0
  for (;;) {
    const res = await db.collection(name).skip(skip).limit(100).get()
    out.push(...res.data.map((doc) => {
      const nested = doc.data && typeof doc.data === 'object' && !Array.isArray(doc.data) ? doc.data : {}
      const payload = { ...nested, ...doc, _id: doc._id }
      delete payload.data
      return payload
    }))
    if (res.data.length < 100) break
    skip += 100
  }
  return out
}

async function ensureCollection(name) {
  try {
    await db.createCollection(name)
  } catch {
    // 已存在
  }
}

server.get('/api/health', async (_req, res) => {
  try {
    await db.collection('categories').limit(1).get()
    res.json({ code: 200, message: 'ok', data: { env: ENV_ID, db: true, searchApi: Boolean(SEARCH_API_BASE) } })
  } catch (e) {
    res.status(503).json({ code: 503, message: e.message || '数据库不可用', data: null })
  }
})

server.get('/api/qr', async (req, res) => {
  const text = String(req.query.text || '')
  if (!text || text.length > 900) return res.status(400).send('bad text')
  try {
    const buffer = await qrcode.toBuffer(text, { width: 420, margin: 1, errorCorrectionLevel: 'M' })
    res.set('Content-Type', 'image/png')
    res.set('Cache-Control', 'public, max-age=3600')
    res.send(buffer)
  } catch (e) {
    res.status(500).send('qr failed')
  }
})

server.get('/p/:id', async (req, res) => {
  try {
    const id = String(req.params.id || '')
    const spus = await allDocs('spus')
    const spu = spus.find((s) => s.id === id)
    if (!spu) return res.status(404).send('商品不存在')
    const offers = (await allDocs('offers')).filter((o) => o.spuId === id && o.status === 'active')
    const merchant = (await allDocs('merchants')).find((m) => m.id === spu.merchantId)
    const minPrice = offers.length ? Math.min(...offers.map((o) => Number(o.price) || 0)) : Number(spu.initialPrice) || 0
    const imagePath = (spu.images && spu.images[0]) || ''
    let imageSrc = ''
    if (imagePath) {
      const candidates = [
        path.resolve(process.cwd(), '..', 'lamp-mall-miniprogram', imagePath.replace(/^\//, '')),
        path.resolve(process.cwd(), '..', 'lamp-mall', 'public', imagePath.replace(/^\//, '')),
      ]
      const file = candidates.find((p) => fs.existsSync(p))
      if (file) {
        const ext = path.extname(file).slice(1).toLowerCase()
        const mime = ext === 'svg' ? 'image/svg+xml' : ext === 'png' ? 'image/png' : 'image/jpeg'
        imageSrc = `data:${mime};base64,${fs.readFileSync(file).toString('base64')}`
      }
    }
    const esc = (v) => String(v == null ? '' : v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
    const features = (spu.features || []).map((f) => `<li>${esc(f)}</li>`).join('')
    res.set('Content-Type', 'text/html; charset=utf-8')
    res.send(`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${esc(spu.title)} · 灯具商城</title><style>
body{margin:0;background:#f4f0e9;color:#17191f;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}
.card{max-width:680px;margin:0 auto;background:#fff;min-height:100vh}
.img{width:100%;aspect-ratio:1/1;object-fit:contain;background:#f4f0e9;display:block}
.body{padding:26px 24px 42px}.brand{color:#8f8478;font-size:13px;letter-spacing:2px}.title{font-size:30px;line-height:1.35;margin:10px 0 12px;font-weight:600}
.price{color:#c47c22;font-size:40px;font-weight:700}.price small{font-size:18px}.desc{color:#5f5a52;font-size:16px;line-height:1.8;margin:20px 0}
ul{padding-left:20px;color:#5f5a52;line-height:1.9}.foot{margin-top:28px;padding-top:18px;border-top:1px solid #eee;color:#8f8478;font-size:13px}
</style></head><body><main class="card">
${imageSrc ? `<img class="img" src="${imageSrc}" alt="${esc(spu.title)}"/>` : ''}
<div class="body"><div class="brand">${esc(merchant ? merchant.brand : '灯具商城')}</div>
<h1 class="title">${esc(spu.title)}</h1>
<div class="price"><small>¥</small>${Number(minPrice).toFixed(2)}</div>
<p class="desc">${esc(spu.description)}</p>
<ul>${features}</ul>
<div class="foot">灯具商城 · 品质灯具精选<br/>如需购买，请在微信小程序内打开本商品。</div>
</div></main></body></html>`)
  } catch (e) {
    res.status(500).send('商品页加载失败')
  }
})

server.get(/^\/media\//, async (req, res) => {
  if (!SEARCH_API_BASE) return res.status(503).send('no media service')
  try {
    const upstream = await fetch(SEARCH_API_BASE + req.originalUrl)
    if (!upstream.ok) return res.status(upstream.status).send('media not found')
    const type = upstream.headers.get('content-type') || 'image/jpeg'
    res.set('Content-Type', type)
    res.set('Cache-Control', 'public, max-age=86400')
    res.send(Buffer.from(await upstream.arrayBuffer()))
  } catch (e) {
    res.status(502).send('media proxy failed')
  }
})

server.post('/api/friend-search', async (req, res) => {
  if (!SEARCH_API_BASE) return res.status(503).json({ code: 503, message: '图搜服务未配置', data: null })
  const base64 = String((req.body && req.body.imageBase64) || '').replace(/^data:[^,]+,/, '')
  if (!base64) return res.status(400).json({ code: 400, message: '缺少图片', data: null })
  try {
    const data = await searchImage(base64)
    res.json({ code: 200, message: 'ok', data })
  } catch (e) {
    res.status(502).json({ code: 502, message: e.message || '图搜服务不可用', data: null })
  }
})

server.post('/api/upload', async (req, res) => {
  const dataUrl = String((req.body && req.body.dataUrl) || '')
  const match = /^data:image\/(png|jpeg|webp);base64,(.+)$/i.exec(dataUrl)
  if (!match) return res.status(400).json({ code: 400, message: '只支持 PNG/JPEG/WebP 图片', data: null })
  try {
    const buffer = Buffer.from(match[2], 'base64')
    if (!buffer.length || buffer.length > 8 * 1024 * 1024) throw new Error('图片大小需在 8MB 以内')
    const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase()
    const result = await app.uploadFile({
      cloudPath: `settings/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`,
      fileContent: buffer,
    })
    res.json({ code: 200, message: 'ok', data: { fileID: result.fileID } })
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message || '上传失败', data: null })
  }
})

server.get('/api/media', async (req, res) => {
  const fileId = String(req.query.fileId || '')
  if (!fileId.startsWith('cloud://')) return res.status(400).send('invalid fileId')
  try {
    const result = await app.downloadFile({ fileID: fileId })
    const content = result && result.fileContent
    if (!content) return res.status(404).send('not found')
    const buffer = Buffer.isBuffer(content) ? content : Buffer.from(content)
    res.set('Content-Type', 'image/jpeg')
    res.set('Cache-Control', 'private, max-age=300')
    res.send(buffer)
  } catch (e) {
    res.status(500).send(e.message || 'media unavailable')
  }
})

function privateHost(hostname) {
  const host = String(hostname || '').toLowerCase()
  if (host === 'localhost' || host.endsWith('.local') || host === '::1') return true
  if (/^(127\.|10\.|192\.168\.|169\.254\.)/.test(host)) return true
  const m = host.match(/^172\.(\d+)\./)
  if (m && Number(m[1]) >= 16 && Number(m[1]) <= 31) return true
  return false
}

server.post('/api/collect', async (req, res) => {
  const raw = String((req.body && req.body.url) || '').trim()
  let target
  try {
    target = new URL(raw)
  } catch {
    return res.status(400).json({ code: 400, message: '商品链接格式不正确', data: null })
  }
  if (!/^https?:$/.test(target.protocol) || privateHost(target.hostname)) {
    return res.status(400).json({ code: 400, message: '只允许采集公网 http/https 商品页', data: null })
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 12000)
  try {
    const page = await fetch(target.toString(), {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36',
        accept: 'text/html,application/xhtml+xml',
      },
    })
    if (!page.ok) throw new Error('目标页面返回 HTTP ' + page.status)
    const finalHost = new URL(page.url).hostname
    if (privateHost(finalHost)) throw new Error('目标页面重定向到内网地址，已拒绝')
    const type = page.headers.get('content-type') || ''
    if (!type.includes('text/html')) throw new Error('目标链接不是 HTML 商品页')
    const html = (await page.text()).slice(0, 800000)
    const pick = (re) => {
      const m = html.match(re)
      return m ? m[1].trim() : ''
    }
    const title = pick(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) || pick(/<title[^>]*>([^<]+)<\/title>/i)
    const description = pick(/<meta[^>]+(?:property|name)=["'](?:og:)?description["'][^>]+content=["']([^"']+)["']/i)
    const images = []
    const imageRe = /<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]+content=["']([^"']+)["']/gi
    let match
    while ((match = imageRe.exec(html)) && images.length < 6) {
      try {
        const url = new URL(match[1], target).toString()
        if (!images.includes(url)) images.push(url)
      } catch {
        // 忽略坏地址
      }
    }
    if (!images.length) {
      const fallbackRe = /<img[^>]+(?:src|data-src)=["']([^"']+)["']/gi
      while ((match = fallbackRe.exec(html)) && images.length < 6) {
        try {
          const url = new URL(match[1], target).toString()
          if (!url.startsWith('data:') && !images.includes(url)) images.push(url)
        } catch {
          // 忽略坏地址
        }
      }
    }
    const priceMatch = html.match(/(?:["']price["']\s*:\s*["']?|¥\s*)(\d{1,7}(?:\.\d{1,2})?)/i)
    const price = priceMatch ? Number(priceMatch[1]) : 0
    const cloudImages = []
    for (let i = 0; i < images.length && cloudImages.length < 3; i += 1) {
      try {
        const imageTarget = new URL(images[i])
        if (!/^https?:$/.test(imageTarget.protocol) || privateHost(imageTarget.hostname)) continue
        const imageRes = await fetch(imageTarget.toString(), { signal: AbortSignal.timeout(8000) })
        if (!imageRes.ok) continue
        const buffer = Buffer.from(await imageRes.arrayBuffer())
        if (!buffer.length || buffer.length > 8 * 1024 * 1024) continue
        const type = imageRes.headers.get('content-type') || ''
        const ext = type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : 'jpg'
        const uploaded = await app.uploadFile({
          cloudPath: `collected/${Date.now()}-${i}.${ext}`,
          fileContent: buffer,
        })
        if (uploaded && uploaded.fileID) cloudImages.push(uploaded.fileID)
      } catch {
        // 单张图片失败不影响整体采集
      }
    }
    res.json({
      code: 200,
      message: 'ok',
      data: { title: title.slice(0, 120), description: description.slice(0, 500), images, cloudImages, price, sourceUrl: target.toString() },
    })
  } catch (e) {
    const message = e.name === 'AbortError' ? '采集超时，目标页面未响应' : e.message || '采集失败'
    res.status(502).json({ code: 502, message, data: null })
  } finally {
    clearTimeout(timer)
  }
})

server.get('/api/admin/reviews', async (_req, res) => {
  try {
    const [reviews, spus, merchants] = await Promise.all([allDocs('reviews'), allDocs('spus'), allDocs('merchants')])
    const spuMap = new Map(spus.map((spu) => [spu._id || spu.id, spu]))
    const merchantMap = new Map(merchants.map((m) => [m._id || m.id, m]))
    const rows = reviews.map((review) => {
      const spu = spuMap.get(review.spuId)
      const merchant = spu ? merchantMap.get(spu.merchantId) : null
      return {
        review: Object.assign({}, review, { id: review._id || review.id, status: review.status || 'visible', reply: review.reply || '' }),
        spuTitle: spu ? spu.title : '商品已删除',
        merchantName: merchant ? merchant.brand : '—',
      }
    }).sort((a, b) => String(b.review.createdAt || '').localeCompare(String(a.review.createdAt || '')))
    res.json({ code: 200, message: 'ok', data: rows })
  } catch (e) {
    res.status(503).json({ code: 503, message: e.message || '评价读取失败', data: null })
  }
})

server.get('/api/admin/reviews/unread', async (req, res) => {
  const since = String(req.query.since || '')
  try {
    const query = since
      ? db.collection('reviews').where({ createdAt: db.command.gt(since) })
      : db.collection('reviews')
    const result = await query.count()
    res.json({ code: 200, message: 'ok', data: { count: Number(result.total) || 0 } })
  } catch (e) {
    res.status(503).json({ code: 503, message: e.message || '未读评论统计失败', data: null })
  }
})

server.post('/api/admin/reviews/:id/reply', async (req, res) => {
  const id = String(req.params.id || '')
  const reply = String((req.body && req.body.reply) || '').trim()
  if (!id || !reply) return res.status(400).json({ code: 400, message: '请填写回复内容', data: null })
  try {
    const raw = (await db.collection('reviews').doc(id).get()).data[0]
    if (!raw) return res.status(404).json({ code: 404, message: '评价不存在', data: null })
    const current = { ...raw }
    delete current._id
    delete current.data
    const repliedAt = new Date().toISOString()
    const next = { ...current, reply, repliedAt }
    await db.collection('reviews').doc(id).set(next)
    res.json({ code: 200, message: 'ok', data: { review: Object.assign({}, current, { id, reply, repliedAt }) } })
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message || '回复失败', data: null })
  }
})

server.post('/api/admin/reviews/:id/visibility', async (req, res) => {
  const id = String(req.params.id || '')
  const status = String((req.body && req.body.status) || '')
  if (!id || (status !== 'visible' && status !== 'hidden')) return res.status(400).json({ code: 400, message: '状态不合法', data: null })
  try {
    const raw = (await db.collection('reviews').doc(id).get()).data[0]
    if (!raw) return res.status(404).json({ code: 404, message: '评价不存在', data: null })
    const current = { ...raw }
    delete current._id
    delete current.data
    await db.collection('reviews').doc(id).set({ ...current, status })
    res.json({ code: 200, message: 'ok', data: { review: Object.assign({}, current, { id, status }) } })
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message || '更新失败', data: null })
  }
})

server.get('/api/sync/pull', async (_req, res) => {
  try {
    const data = {}
    for (const name of COLLECTIONS) {
      try {
        data[name] = await allDocs(name)
      } catch {
        data[name] = []
      }
    }
    res.json({ code: 200, message: 'ok', data })
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message || '拉取失败', data: null })
  }
})

server.get('/api/sync/pull/:collection', async (req, res) => {
  const name = String(req.params.collection)
  if (!COLLECTIONS.includes(name)) {
    return res.status(400).json({ code: 400, message: '不允许读取该集合', data: null })
  }
  try {
    res.json({ code: 200, message: 'ok', data: await allDocs(name) })
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message || '拉取失败', data: null })
  }
})

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

function cleanDoc(doc) {
  if (!doc || typeof doc !== 'object') return null
  const data = { ...doc }
  delete data._id
  return data
}

function mergeField(base, current, local, path, conflicts) {
  if (same(local, base)) return current
  if (same(current, base)) return local
  if (same(local, current)) return local
  if (isPlainObject(base) && isPlainObject(current) && isPlainObject(local)) {
    const keys = new Set([...Object.keys(base), ...Object.keys(current), ...Object.keys(local)])
    const out = {}
    for (const key of keys) {
      const child = mergeField(base[key], current[key], local[key], path ? `${path}.${key}` : key, conflicts)
      if (child !== undefined) out[key] = child
    }
    return out
  }
  conflicts.push(path)
  return local
}

// 三方合并：base=上次同步版本，current=云库当前，local=本次本地修改
function mergeDoc(baseDoc, currentDoc, localDoc) {
  const base = cleanDoc(baseDoc) || {}
  const current = cleanDoc(currentDoc)
  const local = cleanDoc(localDoc)
  const conflicts = []
  if (!current) return { doc: local, conflicts }
  if (!local) return { doc: current, conflicts }
  const keys = new Set([...Object.keys(base), ...Object.keys(current), ...Object.keys(local)])
  const out = {}
  for (const key of keys) {
    const value = mergeField(base[key], current[key], local[key], key, conflicts)
    if (value !== undefined) out[key] = value
  }
  return { doc: out, conflicts }
}

async function getDoc(name, id) {
  try {
    const res = await db.collection(name).doc(id).get()
    const raw = res.data && res.data[0]
    if (!raw) return null
    return raw.data && typeof raw.data === 'object' && !Array.isArray(raw.data) ? raw.data : raw
  } catch {
    return null
  }
}

const managedOrderId = /^ord-[a-f0-9]{32}$/

async function mergeOffer(change, id) {
  return db.runTransaction(async (tx) => {
    const current = await readDocument(tx, 'offers', id)
    const { doc, conflicts } = mergeDoc(change.base || null, current, change.doc)
    if (!doc) return null
    // An older browser snapshot must not overwrite stock reserved by the order service.
    if (current?.openOrderCount || conflicts.includes('stock')) doc.stock = current.stock
    if (current?.openOrderCount !== undefined) doc.openOrderCount = current.openOrderCount
    else delete doc.openOrderCount
    doc.id ||= id
    await setDocument(tx, 'offers', id, doc)
    return { id, conflicts }
  })
}

server.post('/api/sync/push', async (req, res) => {
  const { collection, docs, changes, deletedIds } = req.body || {}
  if (!COLLECTIONS.includes(collection)) {
    return res.status(400).json({ code: 400, message: '不允许同步该集合', data: null })
  }
  const list = Array.isArray(changes)
    ? changes
    : (Array.isArray(docs) ? docs.map((doc) => ({ id: doc.id || doc._id, doc, base: null })) : (Array.isArray(deletedIds) ? [] : null))
  if (!list) {
    return res.status(400).json({ code: 400, message: 'docs/changes 必须是数组', data: null })
  }
  try {
    await ensureCollection(collection)
    let count = 0
    const results = []
    for (const id of Array.isArray(deletedIds) ? deletedIds : []) {
      const key = String(id || '')
      if (!key) continue
      if (collection === 'auditLogs') continue
      if (collection === 'orders' && managedOrderId.test(key)) continue
      if (collection === 'offers') {
        await db.runTransaction(async (tx) => {
          const offer = await readDocument(tx, 'offers', key)
          if (offer) await setDocument(tx, 'offers', key, { ...offer, status: 'expired', deletedAt: new Date().toISOString() })
        })
        continue
      }
      await db.collection(collection).doc(key).remove().catch(() => {})
    }
    for (const change of list) {
      const doc = change.doc || {}
      const id = String(change.id || doc.id || doc._id || '')
      if (!id) continue
      if (collection === 'orders' && (managedOrderId.test(id) || doc.stockManaged)) continue
      if (collection === 'offers') {
        const result = await mergeOffer(change, id)
        if (result) {
          count += 1
          results.push(result)
        }
        continue
      }
      const current = await getDoc(collection, id)
      const { doc: merged, conflicts } = mergeDoc(change.base || null, current, doc)
      if (!merged) continue
      delete merged._id
      merged.id = merged.id || id
      if (Object.keys(merged).filter((key) => key !== 'id').length === 0) continue
      await db.collection(collection).doc(id).set(merged)
      count += 1
      results.push({ id, conflicts })
    }
    res.json({ code: 200, message: 'ok', data: { collection, count, results } })
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message || '写入失败', data: null })
  }
})

// 商品列表：给朋友给的以图搜图前端/接口约定复用
server.get('/api/customer/products', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1)
    const pageSize = Math.min(100, Math.max(1, Number(req.query.page_size) || 20))
    const rows = await allDocs('spus')
    const start = (page - 1) * pageSize
    res.json({
      code: 200,
      message: 'ok',
      data: {
        total: rows.length,
        page,
        page_size: pageSize,
        items: rows.slice(start, start + pageSize),
      },
    })
  } catch (e) {
    res.status(503).json({ code: 503, message: e.message || '数据库不可用', data: null })
  }
})

server.get('/api/customer/search/health', (_req, res) => {
  res.json({
    code: 200,
    message: 'ok',
    data: {
      database: true,
      searchApi: Boolean(SEARCH_API_BASE),
      note: SEARCH_API_BASE ? '已配置外部以图搜图服务' : '未配置 SEARCH_API_BASE，以图搜图返回 503',
    },
  })
})

// 预留：把朋友的以图搜图服务原样代理，避免本后端伪造相似度
server.post('/api/customer/search/image', express.raw({ type: '*/*', limit: '12mb' }), async (req, res) => {
  if (!SEARCH_API_BASE) {
    return res.status(503).json({
      code: 503,
      message: '以图搜图服务未配置，请在 lamp-mall-server/.env 设置 SEARCH_API_BASE',
      data: null,
    })
  }
  try {
    const params = new URLSearchParams({ top_k: String(req.query.top_k || 5) })
    if (req.query.category) params.set('category', String(req.query.category))
    const url = `${SEARCH_API_BASE}/api/customer/search/image?${params.toString()}`
    const upstream = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': req.headers['content-type'] || 'application/octet-stream' },
      body: req.body,
    })
    const text = await upstream.text()
    res.status(upstream.status).type(upstream.headers.get('content-type') || 'application/json').send(text)
  } catch (e) {
    res.status(502).json({ code: 502, message: e.message || '以图搜图服务不可用', data: null })
  }
})

server.listen(PORT, '127.0.0.1', () => {
  console.log(`LampMall backend on http://127.0.0.1:${PORT}`)
  const poll = () => { void pollImageJobs().catch((error) => console.error('[image-jobs] poll failed', error.message)) }
  void Promise.all([ensureCollection('image_jobs'), ensureCollection('auditLogs')]).then(() => {
    setInterval(poll, 700)
    poll()
  })
})
