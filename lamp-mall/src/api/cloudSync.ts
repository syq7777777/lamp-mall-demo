import { DB_VERSION, readDB, saveDBLocal, setDBWriteListener, type DB } from './db'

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
    offers: (raw.offers || []).map(withId),
    orders: (raw.orders || []).map(mapCustomer),
    reviews: (raw.reviews || []).map(mapCustomer),
    addresses: (raw.addresses || []).map(mapCustomer),
    auditLogs: (raw.auditLogs || []).map(withId),
  }
}

async function requestJSON(path: string, init?: RequestInit) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15000)
  try {
    const res = await fetch(url(path), { ...init, signal: controller.signal })
    const body = await res.json().catch(() => null)
    if (!res.ok || !body || body.code !== 200) {
      throw new Error(body?.message || `HTTP ${res.status}`)
    }
    return body
  } finally {
    clearTimeout(timeout)
  }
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
