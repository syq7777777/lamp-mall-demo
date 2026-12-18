import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { once } from 'node:events'
import test from 'node:test'
import vm from 'node:vm'
import express from 'express'
import { adminOrdersRouter } from '../admin-orders.mjs'
import { createImageSearch, createImageWorker } from '../image-search.mjs'
import workflow from '../../lamp-mall-miniprogram/cloudfunctions/mall/order-workflow.js'

const { createOrderWorkflow, timeoutAction } = workflow
const actor = { id: 'admin-1', name: '验收管理员' }
const merchant = { id: 'm1', status: 'approved', brand: '验收商家' }
const yesterday = new Date(Date.now() - 86400000).toISOString()
const tomorrow = new Date(Date.now() + 86400000).toISOString()
const orderInput = {
  requestId: 'request-1', merchantId: 'm1', spuId: 'product-1', skuId: 'sku-1', offerId: 'offer-1',
  customerId: 'phone-13800000001', qty: 1, price: 125, customerAddress: '验收用测试地址',
}

class TestDatabase {
  constructor(wrapped = false) {
    this.wrapped = wrapped
    this.state = {
      users: { 'phone-13800000001': { id: 'phone-13800000001', role: 'customer', phone: '13800000001', name: '验收顾客' } },
      merchants: { m1: merchant },
      spus: { 'product-1': { id: 'product-1', merchantId: 'm1', title: '测试台灯', status: 'on_sale', skus: [{ id: 'sku-1', label: '暖白' }] } },
      offers: { 'offer-1': { id: 'offer-1', merchantId: 'm1', spuId: 'product-1', skuId: 'sku-1', stock: 1, status: 'active', validFrom: yesterday, validTo: tomorrow } },
      orders: {}, auditLogs: {}, image_jobs: {},
    }
    this.queue = Promise.resolve()
    this.command = { lte: (max) => ({ max }) }
  }

  collectionFor(state, name) {
    const docs = state[name]
    const makeQuery = (filter = {}, sort = null, limit = Infinity) => ({
      where: (fields) => makeQuery(fields, sort, limit),
      orderBy: (field) => makeQuery(filter, field, limit),
      limit: (count) => makeQuery(filter, sort, count),
      get: async () => {
        const found = Object.entries(docs).map(([id, row]) => ({ _id: id, ...row })).filter((row) =>
          Object.entries(filter).every(([key, value]) => typeof value === 'object' ? row[key] <= value.max : row[key] === value))
        if (sort) found.sort((a, b) => a[sort] - b[sort])
        return { data: structuredClone(found.slice(0, limit)) }
      },
    })
    return {
      ...makeQuery(),
      doc: (id) => ({
        get: async () => ({ data: docs[id] ? { _id: id, ...structuredClone(docs[id]) } : null }),
        set: async (input) => {
          if (this.failCollection === name) throw new Error('simulated storage failure')
          const data = this.wrapped ? input.data : input
          assert.ok(data && !data._id)
          docs[id] = structuredClone(data)
          return { updated: 1 }
        },
      }),
    }
  }

  collection(name) {
    return this.collectionFor(this.state, name)
  }

  runTransaction(callback) {
    const result = this.queue.then(async () => {
      const draft = structuredClone(this.state)
      const value = await callback({ collection: (name) => this.collectionFor(draft, name) })
      this.state = draft
      return value
    })
    this.queue = result.catch(() => {})
    return result
  }
}

test('concurrent submissions for the last item, response retry and changed payload', async () => {
  const db = new TestDatabase()
  const { create } = createOrderWorkflow(db)
  const [first, second] = await Promise.allSettled([
    create(orderInput, actor), create({ ...orderInput, requestId: 'request-2' }, actor),
  ])
  assert.equal(first.status, 'fulfilled')
  assert.match(second.reason.message, /库存/)
  const order = first.value.order
  assert.equal(order.items[0].offerId, 'offer-1')
  assert.equal(order.customerId, orderInput.customerId)
  assert.equal(order.status, 'pending_confirm')
  assert.equal(db.state.offers['offer-1'].stock, 0)
  assert.equal(db.state.offers['offer-1'].openOrderCount, 1)
  assert.equal(Object.keys(db.state.auditLogs).length, 1)
  assert.equal((await create(orderInput, actor)).order.id, order.id)
  await assert.rejects(create({ ...orderInput, price: 10 }, actor), /提交编号/)
  assert.equal(Object.keys(db.state.orders).length, 1)
  assert.equal(db.state.offers['offer-1'].stock, 0)
})

test('failed audit write rolls back order and stock', async () => {
  const db = new TestDatabase()
  const { create } = createOrderWorkflow(db)
  db.failCollection = 'auditLogs'
  await assert.rejects(create(orderInput, actor), /simulated storage failure/)
  assert.deepEqual(db.state.orders, {})
  assert.equal(db.state.offers['offer-1'].stock, 1)
  assert.equal(db.state.offers['offer-1'].openOrderCount, undefined)
})

test('changed offer, invalid quantity, offline SKU and missing customer are rejected', async () => {
  const db = new TestDatabase()
  const { create } = createOrderWorkflow(db)
  await assert.rejects(create({ ...orderInput, offerId: 'missing' }, actor), /报价/)
  await assert.rejects(create({ ...orderInput, qty: 0 }, actor), /数量/)
  db.state.spus['product-1'].status = 'off_sale'
  await assert.rejects(create(orderInput, actor), /下架/)
  db.state.spus['product-1'].status = 'on_sale'
  await assert.rejects(create({ ...orderInput, customerId: 'missing' }, actor), /客户/)
  assert.equal(db.state.offers['offer-1'].stock, 1)
})

test('WeChat cancellation and automatic expiry cannot both release inventory', async () => {
  const db = new TestDatabase(true)
  const { create, change } = createOrderWorkflow(db, true)
  const { order } = await create(orderInput, actor)
  db.state.orders[order.id].createdAt = new Date(Date.now() - 25 * 3600000).toISOString()
  assert.equal(timeoutAction(db.state.orders[order.id], Date.now()).status, 'cancelled')
  const cancel = () => change(order.id, { actor, from: ['pending_confirm'], status: 'cancelled', action: '管理员取消', note: '取消测试' })
  const expire = () => change(order.id, { actor: { id: 'system', name: '系统' }, timeout: true })
  await Promise.all([expire(), cancel(), expire()])
  assert.equal(db.state.orders[order.id].status, 'cancelled')
  assert.equal(db.state.offers['offer-1'].stock, 1)
  assert.equal(db.state.offers['offer-1'].openOrderCount, 0)
  assert.equal(Object.keys(db.state.auditLogs).length, 2)
})

test('accept, ship and receive consume the reservation without releasing available stock', async () => {
  const db = new TestDatabase(true)
  const { create, change } = createOrderWorkflow(db, true)
  const { order } = await create(orderInput, actor)
  await change(order.id, { actor: merchant, actorField: 'merchantId', from: ['pending_confirm'], status: 'pending_ship', action: '商家接单', note: '商家接单' })
  await change(order.id, { actor: merchant, actorField: 'merchantId', from: ['pending_ship'], status: 'shipped', action: '商家发货', note: '商家发货', ship: { carrier: '测试', trackingNo: '123' } })
  const { order: complete } = await change(order.id, { actor: { id: order.customerId, name: '顾客' }, actorField: 'customerId', from: ['shipped'], status: 'completed', action: '收货', note: '收货' })
  assert.equal(complete.status, 'completed')
  assert.equal(complete.ship.trackingNo, '123')
  assert.equal(db.state.offers['offer-1'].openOrderCount, 0)
  assert.equal(db.state.offers['offer-1'].stock, 0)
})

test('orders entered as already shipped reduce stock without leaving an open reservation', async () => {
  const db = new TestDatabase()
  const { create } = createOrderWorkflow(db)
  const { order, offer } = await create({ ...orderInput, shippingStatus: 'shipped', trackingNo: '123', shippingVoucher: 'test-reference' }, actor)
  assert.equal(order.status, 'shipped')
  assert.equal(offer.stock, 0)
  assert.equal(offer.openOrderCount, undefined)
})

test('management HTTP endpoint confirms only after a commit and supports retry', async (t) => {
  const db = new TestDatabase()
  const admin = { ...actor, phone: '13700000011', role: 'admin', password: 'test-pass' }
  db.state.users[admin.id] = admin
  const app = express()
  app.use(express.json())
  app.use('/api/admin/orders', adminOrdersRouter(db, async (name) => (await db.collection(name).get()).data))
  const server = app.listen(0, '127.0.0.1')
  t.after(() => new Promise((resolve) => server.close(resolve)))
  await once(server, 'listening')
  const endpoint = `http://127.0.0.1:${server.address().port}/api/admin/orders`
  const post = (path, body, token) => fetch(endpoint + path, {
    method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  })
  const login = await post('/session', { phone: admin.phone, password: admin.password })
  assert.equal(login.status, 200)
  const { data: { token } } = await login.json()
  db.failCollection = 'auditLogs'
  const failed = await post('', orderInput, token)
  assert.equal(failed.status, 503)
  assert.equal(Object.keys(db.state.orders).length, 0)
  db.failCollection = null
  const success = await post('', orderInput, token)
  assert.equal(success.status, 200)
  const { data: { order } } = await success.json()
  const retry = await post('', orderInput, token).then((res) => res.json())
  assert.equal(retry.data.order.id, order.id)
  assert.equal(db.state.offers['offer-1'].stock, 0)
  const cancellation = await post(`/${order.id}/cancel`, { reason: '课程验收测试' }, token)
  assert.equal(cancellation.status, 200)
  assert.equal(db.state.orders[order.id].status, 'cancelled')
  assert.equal(db.state.offers['offer-1'].stock, 1)
})

const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII='

test('image search uses the actual image format, stable product IDs and explicit no-hit', async () => {
  const map = { 'lamp-1': { spuId: 'spu-01', image: '/lamp.jpg' } }
  const stub = (hit) => async (url, init) => {
    assert.match(url, /\/api\/customer\/search\/image\?top_k=8$/)
    assert.equal(init.body.get('file').type, 'image/png')
    return Response.json({ code: 200, data: { hit, results: [{ assetId: 'lamp-1', score: 0.9 }] } })
  }
  const search = createImageSearch('http://127.0.0.1:8001', map, stub(true))
  assert.deepEqual((await search(png)).results[0], { assetId: 'lamp-1', score: 0.9, spuId: 'spu-01', mallImage: '/lamp.jpg' })
  assert.deepEqual((await createImageSearch('http://127.0.0.1:8001', map, stub(false))(png)).results, [])
  await assert.rejects(search(Buffer.from('not an image').toString('base64')), /JPEG/)
})

test('image worker recovers an abandoned job and clears image data on failure or completion', async () => {
  const db = new TestDatabase()
  const now = Date.now()
  db.state.image_jobs = {
    'job-1': { id: 'job-1', status: 'processing', imageBase64: png, createdAt: now - 4000, leaseUntil: now - 1000 },
    'job-2': { id: 'job-2', status: 'pending', imageBase64: 'bad', createdAt: now },
    'job-3': { id: 'job-3', status: 'pending', imageBase64: png, createdAt: now - 61000 },
  }
  const calls = []
  const search = async (base64) => {
    calls.push(base64)
    if (base64 === 'bad') throw new Error('upstream failure')
    return { hit: true, results: [{ spuId: 'spu-01' }] }
  }
  await Promise.all([createImageWorker(db, search)(), createImageWorker(db, search)()])
  assert.deepEqual(calls.sort(), ['bad', png].sort())
  assert.equal(db.state.image_jobs['job-1'].status, 'done')
  assert.equal(db.state.image_jobs['job-2'].status, 'error')
  assert.match(db.state.image_jobs['job-3'].message, /过期/)
  for (const job of Object.values(db.state.image_jobs)) assert.equal(job.imageBase64, '')
})

test('customer page falls back only on service failures and ignores superseded results', async () => {
  const source = await readFile(new URL('../../lamp-mall-miniprogram/pages/image-search/image-search.js', import.meta.url), 'utf8')
  let page
  vm.runInNewContext(source, {
    require: (name) => name === '../../config' ? { CLOUD_ENV: 'mock' } : {},
    Page: (input) => { page = input }, setTimeout, clearTimeout,
  })
  const state = { ...page, data: { lang: 'zh' }, setData(data) { Object.assign(this.data, data) } }
  state.searchCloud = async () => { throw new Error('upstream down') }
  state.extract = async () => ({})
  state.searchLocal = async () => [{ spuId: 'spu-01' }]
  await state.start('test.png')
  assert.equal(state.data.localMatch, true)
  assert.equal(state.data.hits[0].spuId, 'spu-01')
  state.searchCloud = async () => []
  await state.start('no-hit.png')
  assert.equal(state.data.stage, 'empty')
  assert.equal(state.data.localMatch, false)
  let resolveOld
  state.searchCloud = (path) => path === 'old.png' ? new Promise((resolve) => { resolveOld = resolve }) : Promise.resolve([{ spuId: 'current' }])
  const old = state.start('old.png')
  await state.start('current.png')
  resolveOld([{ spuId: 'old' }])
  await old
  assert.equal(state.data.hits[0].spuId, 'current')
})
