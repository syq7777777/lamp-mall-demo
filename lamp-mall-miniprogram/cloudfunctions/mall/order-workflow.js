const { createHash, randomUUID } = require('node:crypto')

class OrderError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function checkResult(result) {
  if (result && result.code) throw result
  return result
}

async function readDocument(source, collection, id) {
  const result = checkResult(await source.collection(collection).doc(id).get())
  const row = Array.isArray(result.data) ? result.data[0] : result.data
  if (!row) return null
  const { data, ...fields } = row
  return { ...data, ...fields }
}

function setDocument(source, collection, id, row, wrapped = false) {
  const { _id, ...data } = row
  return source.collection(collection).doc(id).set(wrapped ? { data } : data).then(checkResult)
}

function timeoutAction(order, now) {
  if (!order.timeoutEnabled) return null
  const elapsed = (at, days) => now - Date.parse(at) >= days * 86400000
  if (order.status === 'pending_confirm' && elapsed(order.createdAt, 1)) {
    return { status: 'cancelled', note: '商家超时未确认，订单自动取消' }
  }
  if (order.status === 'pending_ship' && elapsed(order.updatedAt, 2)) {
    return { status: 'cancelled', note: '商家超时未发货，订单自动取消' }
  }
  if (order.status === 'shipped' && elapsed(order.ship?.shippedAt || order.updatedAt, 7)) {
    return { status: 'completed', note: '发货 7 天未确认收货，系统自动完成订单' }
  }
  return null
}

function auditRecord(order, actor, before, action, note) {
  return {
    id: `log-${randomUUID()}`,
    at: order.updatedAt,
    operatorId: actor.id,
    operatorName: actor.brand || actor.name,
    action,
    targetType: 'order',
    targetId: order.id,
    targetLabel: order.no,
    before,
    after: order.status,
    note,
  }
}

function orderCommand(input) {
  const str = (value) => typeof value === 'string' ? value.trim() : ''
  const command = {
    requestId: str(input.requestId),
    merchantId: str(input.merchantId),
    spuId: str(input.spuId),
    skuId: str(input.skuId),
    offerId: str(input.offerId),
    customerId: str(input.customerId),
    customerAddressId: str(input.customerAddressId),
    qty: input.qty,
    price: input.price,
    customerAddress: str(input.customerAddress),
    serviceName: str(input.serviceName),
    note: str(input.note),
    shippingStatus: input.shippingStatus ?? 'unshipped',
    trackingNo: str(input.trackingNo),
    shippingVoucher: str(input.shippingVoucher),
    procurementStatus: input.procurementStatus ?? 'unpurchased',
  }
  const { requestId, merchantId, spuId, skuId, offerId, customerId, qty, price, shippingStatus, trackingNo, shippingVoucher, procurementStatus } = command
  if (![requestId, merchantId, spuId, skuId, offerId, customerId].every((id) => /^[\w-]{1,128}$/.test(id))) {
    throw new OrderError(400, '请选择商家、规格、有效报价及客户')
  }
  const cents = Math.round(price * 100)
  if (!Number.isSafeInteger(qty) || qty < 1 || !Number.isFinite(price) || cents < 1 ||
      cents / 100 !== price || !Number.isSafeInteger(qty * cents)) {
    throw new OrderError(400, '数量必须为正整数，价格必须大于零且最多两位小数')
  }
  if (!['shipped', 'unshipped'].includes(shippingStatus) || !['purchased', 'unpurchased'].includes(procurementStatus)) {
    throw new OrderError(400, '发货或采购状态不合法')
  }
  if (shippingStatus === 'shipped' && (!trackingNo || !shippingVoucher)) {
    throw new OrderError(400, '已发货需要填写快递单号并上传凭证')
  }
  return command
}

const hash = (value) => createHash('sha256').update(value).digest('hex')

function createOrderWorkflow(db, wrapped = false) {
  const save = (tx, name, id, row) => setDocument(tx, name, id, row, wrapped)

  async function create(input, admin, customerDocumentId) {
    const command = orderCommand(input)
    const id = `ord-${hash(`${admin.id}:${command.requestId}`).slice(0, 32)}`
    const requestHash = hash(JSON.stringify(command))
    return db.runTransaction(async (tx) => {
      const existing = await readDocument(tx, 'orders', id)
      if (existing) {
        if (existing.requestHash !== requestHash) throw new OrderError(409, '提交编号已被其他订单使用')
        const offer = await readDocument(tx, 'offers', command.offerId)
        return { order: existing, offer }
      }
      const offer = await readDocument(tx, 'offers', command.offerId)
      const spu = await readDocument(tx, 'spus', command.spuId)
      const merchant = await readDocument(tx, 'merchants', command.merchantId)
      const customer = await readDocument(tx, 'users', customerDocumentId || command.customerId)
      const sku = spu?.skus?.find((item) => item.id === command.skuId)
      const now = Date.now()
      if (!sku || spu.status !== 'on_sale' || spu.recycled || spu.merchantId !== command.merchantId ||
          merchant?.status !== 'approved' || merchant.blacklisted || merchant.deletedAt) {
        throw new OrderError(409, '商品已下架、规格失效或商家不可用，请刷新后重试')
      }
      if (!offer || offer.deletedAt || offer.spuId !== command.spuId || offer.skuId !== command.skuId ||
          offer.merchantId !== command.merchantId || offer.status !== 'active' ||
          !(Date.parse(offer.validFrom) <= now && now < Date.parse(offer.validTo))) {
        throw new OrderError(409, '报价已失效，请重新选择')
      }
      if (!Number.isSafeInteger(offer.stock) || offer.stock < command.qty) {
        throw new OrderError(409, `可用库存仅剩 ${Number.isSafeInteger(offer.stock) ? offer.stock : 0} 件`)
      }
      if (!customer || customer.role !== 'customer' || customer.deleted || customer.status === 'disabled' ||
          !/^1\d{10}$/.test(customer.phone) ||
          ![customer.id, customer._id, `phone-${customer.phone}`].includes(command.customerId)) {
        throw new OrderError(409, '客户不可用或未绑定有效手机号，请重新选择')
      }

      let chosenAddress = null
      if (command.customerAddressId) {
        chosenAddress = await readDocument(tx, 'addresses', command.customerAddressId)
        const ownerIds = [customer.id, customer._id, customerDocumentId, command.customerId, `phone-${customer.phone}`].filter(Boolean)
        if (!chosenAddress || !ownerIds.includes(chosenAddress.customerId)) {
          throw new OrderError(409, '请选择该顾客在顾客端保存的收货地址')
        }
      }

      const at = new Date(now).toISOString()
      const shipped = command.shippingStatus === 'shipped'
      const actor = admin.name
      const timeline = [{ at, status: 'created', text: `管理端创建订单，对接客服：${command.serviceName || '—'}`, operator: actor }]
      if (shipped) timeline.push({ at, status: 'shipped', text: `平台代发：${command.trackingNo}`, operator: actor })
      const order = {
        id,
        no: `LM${at.slice(0, 10).replace(/-/g, '')}${id.slice(4, 16).toUpperCase()}`,
        customerId: `phone-${customer.phone}`,
        customerName: customer.name,
        customerPhone: customer.phone,
        merchantId: command.merchantId,
        merchantName: merchant.brand,
        items: [{
          id: `${id}-item`, spuId: command.spuId, skuId: command.skuId, offerId: command.offerId,
          merchantId: command.merchantId, merchantName: merchant.brand,
          title: spu.title, image: spu.images?.[0] || '', skuLabel: sku.label,
          unitPrice: command.price, qty: command.qty, reviewed: false,
        }],
        amount: Math.round(command.price * 100) * command.qty / 100,
        address: chosenAddress
          ? { receiver: chosenAddress.receiver || customer.name, phone: chosenAddress.phone || customer.phone, region: chosenAddress.region || '', detail: chosenAddress.detail || '' }
          : { receiver: customer.name, phone: customer.phone, region: '', detail: command.customerAddress },
        status: shipped ? 'shipped' : 'pending_confirm',
        timeline,
        ship: shipped ? { carrier: '平台代发', trackingNo: command.trackingNo, voucher: command.shippingVoucher, shippedAt: at } : null,
        payment: null,
        payDeadline: null,
        cancelReason: null,
        createdAt: at,
        updatedAt: at,
        source: 'admin',
        stockManaged: true,
        requestHash,
        note: command.note,
        timeoutEnabled: true,
        procurementStatus: command.procurementStatus,
        procurementReceipt: null,
      }
      const updatedOffer = { ...offer, stock: offer.stock - command.qty }
      if (!shipped) updatedOffer.openOrderCount = (offer.openOrderCount || 0) + 1
      const audit = auditRecord(order, admin, '无', '管理端创建订单', command.note || '管理端代客建单')
      await save(tx, 'offers', command.offerId, updatedOffer)
      await save(tx, 'orders', id, order)
      await save(tx, 'auditLogs', audit.id, audit)
      return { order, offer: updatedOffer, audit }
    })
  }

  async function change(id, { actor, from, status, action, note, ship, actorField, procurementReceipt, timeout }) {
    return db.runTransaction(async (tx) => {
      const order = await readDocument(tx, 'orders', id)
      if (!order?.stockManaged) throw new OrderError(404, '订单不存在')
      if (actorField && order[actorField] !== actor.id) throw new OrderError(403, '无权操作该订单')

      const now = Date.now()
      const expiry = timeoutAction(order, now)
      if (timeout && !expiry) return { order }
      if (timeout) ({ status, note } = expiry)
      if (!timeout && expiry && !procurementReceipt) throw new OrderError(409, '订单已到期，请刷新后查看最新状态')
      if (from && !from.includes(order.status)) {
        if (order.status === status && status === 'cancelled') return { order }
        throw new OrderError(409, '当前订单状态不支持此操作，请刷新后重试')
      }
      const at = new Date(now).toISOString()
      let offer
      if (['pending_confirm', 'pending_ship'].includes(order.status) && ['cancelled', 'shipped'].includes(status)) {
        const { offerId, qty } = order.items[0]
        offer = await readDocument(tx, 'offers', offerId)
        if (!offer || !Number.isSafeInteger(offer.stock) || !Number.isSafeInteger(offer.openOrderCount) || offer.openOrderCount < 1) {
          throw new OrderError(409, '库存记录异常，请核对报价后重试')
        }
        offer.openOrderCount -= 1
        if (status === 'cancelled') offer.stock += qty
        await save(tx, 'offers', offerId, offer)
      }
      const updated = { ...order }
      if (procurementReceipt) {
        if (order.status === 'cancelled') throw new OrderError(409, '已取消订单不能标记采购到货')
        updated.procurementStatus = 'purchased'
        updated.procurementReceipt = procurementReceipt
      } else {
        updated.updatedAt = at
        updated.status = status
        if (status === 'cancelled') updated.cancelReason = note
        if (ship) updated.ship = { ...ship, shippedAt: at }
        const message = status === 'cancelled' ? `${note}，库存已释放` : note
        updated.timeline = [...order.timeline, { at, status, text: message, operator: actor.brand || actor.name }]
      }
      const audit = auditRecord({ ...updated, updatedAt: at }, actor, order.status,
        timeout ? (status === 'cancelled' ? '订单超时自动取消' : '订单超时自动完成') : action, note)
      await save(tx, 'orders', id, updated)
      await save(tx, 'auditLogs', audit.id, audit)
      return { order: updated, offer, audit }
    })
  }

  return { create, change }
}

module.exports = { OrderError, createOrderWorkflow, readDocument, setDocument, timeoutAction }
