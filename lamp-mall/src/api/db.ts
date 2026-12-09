import type { Address, AuditLog, Category, Merchant, Offer, Order, Review, Spu, User } from '../types'
import {
  addresses as seedAddresses,
  auditLogs as seedAuditLogs,
  categories as seedCategories,
  merchants as seedMerchants,
  offers as seedOffers,
  orders as seedOrders,
  reviews as seedReviews,
  spus as seedSpus,
  users as seedUsers,
} from '../data/seed'
import { friendMerchants, friendOffers, friendSpus, friendUsers } from '../data/friend-seed'
import { friendGalleryUpdates } from '../data/friend-gallery-updates'
import { productCopy } from '../data/product-copy'

export interface DB {
  version: number
  users: User[]
  addresses: Address[]
  merchants: Merchant[]
  categories: Category[]
  spus: Spu[]
  offers: Offer[]
  orders: Order[]
  reviews: Review[]
  auditLogs: AuditLog[]
}

const DB_KEY = 'lumina.mall.db.v1'
export const DB_STORAGE_KEY = DB_KEY
const LEGACY_SESSION_KEY = 'lumina.mall.session.v1'
export const DB_VERSION = 11

/** 三端各自独立的登录态，互不覆盖 */
export type SessionScope = 'customer' | 'merchant' | 'admin'

const SESSION_KEYS: Record<SessionScope, string> = {
  customer: 'lumina.mall.session.customer.v1',
  merchant: 'lumina.mall.session.merchant.v1',
  admin: 'lumina.mall.session.admin.v1',
}

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T

export const createSeedDB = (): DB => ({
  version: DB_VERSION,
  users: clone(seedUsers),
  addresses: clone(seedAddresses),
  merchants: clone(seedMerchants),
  categories: clone(seedCategories),
  spus: clone(seedSpus),
  offers: clone(seedOffers),
  orders: clone(seedOrders),
  reviews: clone(seedReviews),
  auditLogs: clone(seedAuditLogs),
})

/**
 * 每次读写都以 localStorage 为准：演示数据量很小，避免模块级缓存导致
 * 多实例（例如测试脚本与页面 HMR 后）读到不同的内存副本。
 */
export const readDB = (): DB => {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as DB
      parsed.spus.forEach((spu) => {
        const update = friendGalleryUpdates[spu.id]
        if (!update) return
        spu.images = update.images
        if (update.title) spu.title = update.title
        if (update.subtitle) spu.subtitle = update.subtitle
        spu.description = update.description
        spu.features = update.features
      })
      parsed.spus.forEach((spu) => {
        const copy = productCopy[spu.id]
        if (!copy) return
        if (copy.title) spu.title = copy.title
        spu.description = copy.description
        spu.features = copy.features
      })
      if (parsed.version === 6) {
        const merchantIds = new Set(parsed.merchants.map((m) => m.id))
        const userIds = new Set(parsed.users.map((u) => u.id))
        const spuIds = new Set(parsed.spus.map((s) => s.id))
        const offerIds = new Set(parsed.offers.map((o) => o.id))
        parsed.merchants.push(...friendMerchants.filter((m) => !merchantIds.has(m.id)))
        parsed.users.push(...friendUsers.filter((u) => !userIds.has(u.id)))
        parsed.spus.push(...friendSpus.filter((s) => !spuIds.has(s.id)))
        parsed.offers.push(...friendOffers.filter((o) => !offerIds.has(o.id)))
        parsed.users = dedupeUsers(parsed.users)
        parsed.version = DB_VERSION
        localStorage.setItem(DB_KEY, JSON.stringify(parsed))
        return parsed
      }
      if (parsed.version === 7) {
        parsed.spus.forEach((spu) => {
          const update = friendGalleryUpdates[spu.id]
          if (!update) return
          spu.images = update.images
          spu.description = update.description
          spu.features = update.features
        })
        parsed.version = DB_VERSION
        localStorage.setItem(DB_KEY, JSON.stringify(parsed))
        return parsed
      }
      if (parsed.version === 8) {
        parsed.spus.forEach((spu) => {
          const update = friendGalleryUpdates[spu.id]
          if (!update) return
          spu.images = update.images
          spu.description = update.description
          spu.features = update.features
        })
        parsed.version = DB_VERSION
        localStorage.setItem(DB_KEY, JSON.stringify(parsed))
        return parsed
      }
      if (parsed.version === 9) {
        parsed.spus.forEach((spu) => {
          const update = friendGalleryUpdates[spu.id]
          if (!update) return
          spu.images = update.images
          spu.description = update.description
          spu.features = update.features
        })
        parsed.version = DB_VERSION
        localStorage.setItem(DB_KEY, JSON.stringify(parsed))
        return parsed
      }
      if (parsed.version === 10) {
        parsed.spus.forEach((spu) => {
          const update = friendGalleryUpdates[spu.id]
          if (!update) return
          spu.images = update.images
          if (update.title) spu.title = update.title
          if (update.subtitle) spu.subtitle = update.subtitle
          spu.description = update.description
          spu.features = update.features
        })
        parsed.version = DB_VERSION
        localStorage.setItem(DB_KEY, JSON.stringify(parsed))
        return parsed
      }
      if (parsed.version === DB_VERSION) {
        parsed.users = dedupeUsers(parsed.users)
        return parsed
      }
    }
  } catch {
    /* 数据损坏时回落到种子数据 */
  }
  const seeded = createSeedDB()
  writeDB(seeded)
  return seeded
}

const dedupeUsers = (users: User[]): User[] => {
  const seen = new Map<string, User>()
  users.forEach((user) => {
    const existing = seen.get(user.id)
    if (!existing) {
      seen.set(user.id, user)
      return
    }
    // 同一 ID 的重复记录只保留一份，并补齐先出现记录缺失的字段。
    Object.entries(user).forEach(([key, value]) => {
      const record = existing as unknown as Record<string, unknown>
      if (record[key] === undefined || record[key] === '') record[key] = value
    })
  })
  return Array.from(seen.values())
}

export const saveDBLocal = (db: DB) => {
  localStorage.setItem(DB_KEY, JSON.stringify(db))
}

let writeListener: ((db: DB) => void) | null = null

export const setDBWriteListener = (listener: ((db: DB) => void) | null) => {
  writeListener = listener
}

export const writeDB = (db: DB) => {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db))
    writeListener?.(db)
  } catch (err) {
    // 上传的图片以 data URL 形式占用 localStorage，配额不足时必须明确报错，避免“保存成功但数据丢了”
    if (err instanceof DOMException && /quota/i.test(err.name + err.message)) {
      throw new Error('本地演示存储空间不足，请减少商品图片数量或换一张更小的图片')
    }
    throw new Error('本地演示数据写入失败，请检查浏览器是否禁用了本地存储')
  }
}

export const resetDB = () => {
  writeDB(createSeedDB())
  try {
    localStorage.removeItem(SESSION_KEYS.customer)
    localStorage.removeItem(SESSION_KEYS.merchant)
    localStorage.removeItem(SESSION_KEYS.admin)
    localStorage.removeItem(LEGACY_SESSION_KEY)
  } catch {
    /* ignore */
  }
}

export const readSession = (scope: SessionScope): string | null => {
  try {
    return localStorage.getItem(SESSION_KEYS[scope])
  } catch {
    return null
  }
}

export const writeSession = (scope: SessionScope, userId: string | null) => {
  try {
    if (userId) localStorage.setItem(SESSION_KEYS[scope], userId)
    else localStorage.removeItem(SESSION_KEYS[scope])
  } catch {
    /* ignore */
  }
}

export const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 8)}`
