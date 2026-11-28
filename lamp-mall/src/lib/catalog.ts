import type { DB } from '../api/db'
import type { Offer, SellableOfferView, Sku, SkuSellableView, Spu } from '../types'

/**
 * 前台“可购买”条件（文档 BR-03）：
 * 商家资质有效 + 商品已上架 + SKU 有库存 + 报价已生效且未过期。
 * 此处是单一实现，列表、详情、图搜复用，避免三处口径漂移。
 */
export const isOfferSellable = (offer: Offer, now = Date.now()) =>
  offer.status === 'active' &&
  new Date(offer.validFrom).getTime() <= now &&
  new Date(offer.validTo).getTime() > now &&
  offer.stock > 0

const merchantName = (db: DB, id: string) => db.merchants.find((m) => m.id === id)?.brand ?? '未知商家'

const profitRate = () => {
  try {
    const raw = localStorage.getItem('lumina.platform.settings.v1')
    const rate = raw ? Number(JSON.parse(raw).profitRate) : 1.2
    return rate > 0 ? rate : 1.2
  } catch {
    return 1.2
  }
}

/** 客户端展示价：初始发布价 × 利润率；商家报价更低才覆盖 */
const clientBasePrice = (spu: Spu) =>
  spu.initialPrice && spu.initialPrice > 0 ? spu.initialPrice * profitRate() : null

export const sellableSkus = (spu: Spu, db: DB): SkuSellableView[] => {
  if (spu.status !== 'on_sale') return []
  const merchantOk = db.merchants.find((m) => m.id === spu.merchantId)?.status === 'approved'
  if (!merchantOk) return []

  return spu.skus
    .map((sku) => {
      const offers: SellableOfferView[] = db.offers
        .filter(
          (o) =>
            o.spuId === spu.id &&
            o.skuId === sku.id &&
            isOfferSellable(o) &&
            db.merchants.find((m) => m.id === o.merchantId)?.status === 'approved' &&
            db.spus.find((s) => s.id === o.spuId)?.status === 'on_sale',
        )
        .sort((a, b) => a.price - b.price)
        .map((o) => ({
          offerId: o.id,
          merchantId: o.merchantId,
          merchantName: merchantName(db, o.merchantId),
          price: o.price,
          stock: o.stock,
          validTo: o.validTo,
        }))

      if (!offers.length) return null
      const base = clientBasePrice(spu)
      const prices = offers.map((o) => o.price)
      if (base) prices.push(base)
      return {
        sku,
        offers,
        minPrice: Math.min(...prices),
        maxPrice: Math.max(...prices),
        totalStock: offers.reduce((sum, o) => sum + o.stock, 0),
      }
    })
    .filter((v): v is SkuSellableView => v !== null)
}

export interface ProductCardView {
  id: string
  title: string
  subtitle: string
  brand: string
  image: string
  space: string
  style: string
  categoryId: string
  minPrice: number
  maxPrice: number
  skuCount: number
  merchantCount: number
  sales: number
  colorTemps: string[]
  powers: string[]
}

export const productCardView = (spu: Spu, db: DB): ProductCardView | null => {
  const skus = sellableSkus(spu, db)
  if (!skus.length) return null
  const merchantIds = new Set(skus.flatMap((s) => s.offers.map((o) => o.merchantId)))
  return {
    id: spu.id,
    title: spu.title,
    subtitle: spu.subtitle,
    brand: spu.brand,
    image: spu.images[0],
    space: spu.space,
    style: spu.style,
    categoryId: spu.categoryId,
    minPrice: Math.min(...skus.map((s) => s.minPrice)),
    maxPrice: Math.max(...skus.map((s) => s.maxPrice)),
    skuCount: skus.length,
    merchantCount: merchantIds.size,
    sales: spu.sales,
    colorTemps: [...new Set(skus.map((s) => s.sku.spec.colorTemp))],
    powers: [...new Set(skus.map((s) => s.sku.spec.power))],
  }
}

export const allProductCards = (db: DB): ProductCardView[] =>
  db.spus.map((spu) => productCardView(spu, db)).filter((v): v is ProductCardView => v !== null)

export const skuById = (db: DB, skuId: string): { spu: Spu; sku: Sku } | null => {
  for (const spu of db.spus) {
    const sku = spu.skus.find((s) => s.id === skuId)
    if (sku) return { spu, sku }
  }
  return null
}

export const avgRating = (db: DB, spuId: string) => {
  const list = db.reviews.filter((r) => r.spuId === spuId && r.status === 'visible')
  if (!list.length) return 0
  return list.reduce((sum, r) => sum + r.rating, 0) / list.length
}
