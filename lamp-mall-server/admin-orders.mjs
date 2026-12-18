import { randomBytes, timingSafeEqual } from 'node:crypto'
import { Router } from 'express'
import workflow from '../lamp-mall-miniprogram/cloudfunctions/mall/order-workflow.js'

const { createOrderWorkflow, readDocument, timeoutAction, OrderError } = workflow
const demoAdmin = { id: 'u-adm-1', name: '平台审核员 · 周明', role: 'admin', phone: '13700000001', password: '123456' }

function equalPassword(expected, supplied) {
  const a = Buffer.from(String(expected || ''))
  const b = Buffer.from(typeof supplied === 'string' ? supplied : '')
  return a.length > 0 && a.length === b.length && timingSafeEqual(a, b)
}

export function adminOrdersRouter(db, allDocs) {
  const router = Router()
  const orders = createOrderWorkflow(db)
  const sessions = new Map()
  const respond = (handler) => async (req, res) => {
    try {
      const data = await handler(req)
      res.json({ code: 200, message: 'ok', data })
    } catch (error) {
      if (error instanceof OrderError) {
        res.status(error.status).json({ code: error.status, message: error.message })
      } else if (error.code === 'DATABASE_TRANSACTION_CONFLICT') {
        res.status(409).json({ code: 409, message: '库存或订单刚刚发生变更，请重试' })
      } else {
        console.error('[admin-orders]', error.code || error.message)
        res.status(503).json({ code: 503, message: '云端操作暂未确认，请用同一份表单重试' })
      }
    }
  }

  router.post('/session', respond(async (req) => {
    const { phone, password } = req.body || {}
    const user = (await allDocs('users')).find((row) => row.phone === phone) ||
      (phone === demoAdmin.phone ? demoAdmin : null)
    const expected = user?.password || (user?.id === demoAdmin.id ? demoAdmin.password : '')
    if (user?.role !== 'admin' || user.deleted || user.status === 'disabled' || !equalPassword(expected, password)) {
      throw new OrderError(401, '管理员手机号或密码不正确')
    }
    const now = Date.now()
    for (const [token, session] of sessions) if (session.expiresAt <= now) sessions.delete(token)
    const token = randomBytes(32).toString('hex')
    sessions.set(token, { id: user.id, name: user.name, expiresAt: now + 6 * 60 * 60 * 1000 })
    return { token }
  }))

  router.use((req, res, next) => {
    const token = (req.get('authorization') || '').replace(/^Bearer /, '')
    const actor = sessions.get(token)
    if (!actor || actor.expiresAt <= Date.now()) {
      sessions.delete(token)
      return res.status(401).json({ code: 401, message: '云端订单会话已失效，请退出管理端后重新登录' })
    }
    req.orderActor = actor
    req.orderToken = token
    next()
  })

  router.delete('/session', respond((req) => {
    sessions.delete(req.orderToken)
    return null
  }))

  router.get('/', respond(async () => {
    const rows = await allDocs('orders')
    const now = Date.now()
    for (const [index, order] of rows.entries()) {
      if (!order.stockManaged || !timeoutAction(order, now)) continue
      try {
        const result = await orders.change(order._id || order.id, { actor: { id: 'system', name: '系统' }, timeout: true })
        rows[index] = result.order
      } catch (error) {
        console.error('[order-timeout]', order.id, error.code || error.message)
      }
    }
    return rows
  }))

  router.post('/', respond(async (req) => {
    const input = req.body || {}
    const customer = /^phone-1\d{10}$/.test(input.customerId) && !(await readDocument(db, 'users', input.customerId))
      ? (await allDocs('users')).find((row) => row.role === 'customer' && `phone-${row.phone}` === input.customerId)
      : null
    return orders.create(input, req.orderActor, customer?._id)
  }))

  router.post('/:id/cancel', respond((req) => {
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : ''
    if (!reason) throw new OrderError(400, '请填写平台介入原因')
    return orders.change(req.params.id, {
      actor: req.orderActor, from: ['pending_confirm', 'pending_ship'], status: 'cancelled',
      action: '平台取消订单', note: `平台介入：${reason}`,
    })
  }))

  router.post('/:id/procurement', respond((req) => {
    const receipt = typeof req.body?.receipt === 'string' ? req.body.receipt.trim() : ''
    if (!receipt) throw new OrderError(400, '请填写收据单地址')
    return orders.change(req.params.id, { actor: req.orderActor, action: '采购到货', note: receipt, procurementReceipt: receipt })
  }))

  return router
}
