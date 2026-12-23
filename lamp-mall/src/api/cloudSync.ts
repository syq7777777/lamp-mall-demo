import { DB_VERSION, readDB, saveDBLocal, setDBWriteListener, type DB } from './db'
import type { AuditLog, Offer, Order } from '../types'

const API_BASE = String((import.meta as any).env?.VITE_API_BASE_URL || '').replace(/\/$/, '')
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
] as const

let ready = false
let timer: ReturnType<typeof setTimeout> | null = null
let pending: DB | null = null

const url = (path: string) => `${API_BASE}${path}`
const withId = <T extends Record<string, any>>(item: T): T => ({ ...item, id: item.id || item._id })

function toDB(raw: Record<string, any>, local: DB): DB {
  const mergedUsers = [...(raw.users || []), ...local.users]
  const seen = new Set<string>()
  const users = mergedUsers
    .filter((u: any) => {
      const key = String(u.id || u.phone || u._id || '')
      if (!key || seen.has(key)) return false
      seen.add(key)
      return true
    })
    .map((u: any) => {
      const item = withId(u)
      // 与小程序手机号登录保持同一 customerId，Web 下的单小程序手机号登录可见
      if ((item.role === 'customer' || item.role === 'merchant') && item.phone) {
        return { ...item, id: `phone-${item.phone}` }
      }
      return item
    })
  const idMap = new Map<string, string>()
  for (const u of mergedUsers) {
    if (u.phone && (u.role === 'customer' || u.role === 'merchant')) {
      idMap.set(String(u.id || u._id), `phone-${u.phone}`)
    }
  }
  const mapCustomer = (item: any) => {
    const next = withId(item)
    return idMap.has(String(next.customerId)) ? { ...next, customerId: idMap.get(String(next.customerId)) } : next
  }
  return {
    version: DB_VERSION,
    users,
    categories: (raw.categories || []).map(withId),
    merchants: (raw.merchants || []).map(withId),
    spus: (raw.spus || []).map(withId),
    offers: (raw.offers || []).map(toWebOffer),
    orders: (raw.orders || []).map(mapCustomer),
    reviews: (raw.reviews || []).map(mapCustomer),
    addresses: (raw.addresses || []).map(mapCustomer),
    auditLogs: (raw.auditLogs || []).map(withId),
  }
}

function toWebOffer(offer: Offer) {
  const row = withId(offer)
  return String(row.status) === 'pending_review' ? { ...row, status: 'pending' as const } : row
}

async function requestJSON(path: string, init?: RequestInit) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15000)
  try {
    let res: Response
    try {
      res = await fetch(url(path), { ...init, signal: controller.signal })
    } catch {
      throw new Error('云端操作暂未确认，请检查连接后重试')
    }
    const body = await res.json().catch(() => null)
    if (!res.ok || !body || body.code !== 200) {
      throw new Error(body?.message || `HTTP ${res.status}`)
    }
    return body
  } finally {
    clearTimeout(timeout)
  }
}

const ORDER_SESSION = 'lumina.admin-order-session'

function getOrderToken(): string {
  try {
    const persisted = localStorage.getItem(ORDER_SESSION)
    if (persisted) return persisted
    const legacy = sessionStorage.getItem(ORDER_SESSION)
    if (legacy) {
      localStorage.setItem(ORDER_SESSION, legacy)
      sessionStorage.removeItem(ORDER_SESSION)
      return legacy
    }
  } catch (e) {
    // ignore storage access errors
  }
  return ''
}

function setOrderToken(token: string) {
  localStorage.setItem(ORDER_SESSION, token)
  sessionStorage.removeItem(ORDER_SESSION)
}

function clearOrderToken() {
  try {
    localStorage.removeItem(ORDER_SESSION)
    sessionStorage.removeItem(ORDER_SESSION)
  } catch (e) {
    // ignore storage access errors
  }
}

export async function openOrderSession(phone: string, password: string) {
  clearOrderToken()
  const { data } = await requestJSON('/api/admin/orders/session', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ phone, password }),
  })
  setOrderToken(data.token)
}

export function closeOrderSession() {
  const token = getOrderToken()
  clearOrderToken()
  if (token) void requestJSON('/api/admin/orders/session', {
    method: 'DELETE', headers: { authorization: `Bearer ${token}` },
  }).catch(() => {})
}

interface OrderResult {
  order: Order
  offer?: Offer | null
  audit?: AuditLog
}

function rememberOrderResult(result: OrderResult) {
  const upsert = <T extends { id: string }>(rows: T[], row: T) => [row, ...rows.filter((item) => item.id !== row.id)]
  const update = (db: DB): DB => ({
    ...db,
    orders: upsert(db.orders, result.order),
    offers: result.offer ? upsert(db.offers, result.offer) : db.offers,
    auditLogs: result.audit ? upsert(db.auditLogs, result.audit) : db.auditLogs,
  })
  // Keep the base of already queued sync writes. Moving it forward with a
  // server response would turn an older snapshot's stock into a local edit.
  if (pending) pending = update(pending)
  saveDBLocal(update(readDB()))
}

export async function submitCloudOrder(path: string, input: object): Promise<Order> {
  const token = getOrderToken()
  if (!token) throw new Error('云端订单会话不可用，请确认服务已启动后退出并重新登录管理端')
  const { data } = await (async () => {
    for (let attempt = 0; ; attempt += 1) {
      try {
        return await requestJSON(`/api/admin/orders${path}`, {
          method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
          body: JSON.stringify(input),
        })
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error || '')
        const transient = /HTTP 50[234]|Failed to fetch|暂未确认|连接/.test(message)
        if (attempt === 0 && !path && transient) {
          await new Promise((resolve) => setTimeout(resolve, 800))
          continue
        }
        throw error
      }
    }
  })()
  try {
    rememberOrderResult(data)
  } catch (error) {
    console.warn('[cloudSync] order committed, local cache update failed', error)
  }
  return data.order
}

export async function readCloudOrders(): Promise<Order[]> {
  const token = getOrderToken()
  if (!token) throw new Error('云端订单会话不可用')
  const { data } = await requestJSON('/api/admin/orders', { headers: { authorization: `Bearer ${token}` } })
  if (!Array.isArray(data)) throw new Error('云端订单数据格式异常')
  return data.map(withId)
}

export async function readCloudOffers(): Promise<Offer[]> {
  const { data } = await requestJSON('/api/sync/pull/offers')
  if (!Array.isArray(data)) throw new Error('云端报价数据格式异常')
  return data.map(toWebOffer)
}

async function pushCollection(name: string, changes: any[], deletedIds: string[] = []) {
  if (changes.length === 0 && deletedIds.length === 0) return
  await requestJSON('/api/sync/push', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ collection: name, changes, deletedIds }),
  })
}

function diffCollection(name: string, prev: DB | null, next: DB) {
  const before = new Map<string, any>()
  for (const doc of ((prev as any)?.[name] || [])) {
    const id = String(doc.id || doc._id || '')
    if (id) before.set(id, doc)
  }
  const after = new Map<string, any>()
  const changes: any[] = []
  for (const doc of ((next as any)?.[name] || [])) {
    const id = String(doc.id || doc._id || '')
    if (!id) continue
    after.set(id, doc)
    const base = before.get(id)
    if (!base || JSON.stringify(base) !== JSON.stringify(doc)) {
      changes.push({ id, base: base || null, doc })
    }
  }
  const deletedIds = [...before.keys()].filter((id) => !after.has(id))
  return { changes, deletedIds }
}

async function pushChanges(next: DB) {
  if (!ready) return
  const prev = synced
  try {
    for (const name of COLLECTIONS) {
      const { changes, deletedIds } = diffCollection(name, prev, next)
      if (changes.length || deletedIds.length) {
        await pushCollection(name, changes, deletedIds)
      }
    }
    synced = next
  } catch (e) {
    console.warn('[cloudSync] incremental push failed', e)
  }
}

let synced: DB | null = null
let pushChain: Promise<void> = Promise.resolve()

function schedulePush(db: DB) {
  pending = db
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    if (!pending) return
    const snapshot = pending
    pushChain = pushChain.then(() => pushChanges(snapshot)).catch(() => {})
  }, 700)
}

/**
 * 启动时从本机后端拉取云数据库快照；失败则继续本地演示数据。
 * 后端地址默认走同源 /api（Vite dev proxy 到 8000）。
 */
export async function bootstrapCloud(): Promise<boolean> {
  try {
    const local = readDB()
    const body = await requestJSON('/api/sync/pull')
    const data = body?.data
    if (!data || !Array.isArray(data.categories)) throw new Error('后端返回为空')
    const db = toDB(data, local)
    saveDBLocal(db)
    synced = db
    ready = true
    setDBWriteListener(schedulePush)
    if (db.users.length > (data.users || []).length) {
      void pushCollection('users', db.users.map((user) => ({ id: user.id, base: null, doc: user })))
    }
    return true
  } catch (e) {
    console.warn('[cloudSync] backend failed, fallback to local demo', e)
    ready = false
    return false
  }
}

export function cloudReady() {
  return ready
}
