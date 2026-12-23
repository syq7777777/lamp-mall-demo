/**
 * 领域模型（与《灯具商城需求分析报告》第 5.3 节数据对象对齐）
 * 说明：前端仅消费这些结构；换成真实后端时，接口返回体应保持同名字段，
 * 映射集中在 src/api/index.ts，页面不直接读数据库结构。
 */

export type Role = 'customer' | 'merchant' | 'admin'

export interface User {
  id: string
  name: string
  phone: string
  role: Role
  merchantId?: string
  status?: 'active' | 'disabled'
  /** 管理端账号名与职务 */
  username?: string
  title?: string
  /** 管理端可操作模块；空表示全部 */
  permissions?: string[]
  /** 新建账号密码（演示环境明文） */
  password?: string
  /** 逻辑删除标记 */
  deleted?: boolean
}

/** 平台审核与关键操作审计（NFR-008） */
export interface AuditLog {
  id: string
  at: string
  operatorId: string
  operatorName: string
  action: string
  targetType: 'merchant' | 'product' | 'offer' | 'order' | 'user' | 'review' | 'settings'
  targetId: string
  targetLabel: string
  before: string
  after: string
  note: string
}

export interface Address {
  id: string
  customerId: string
  receiver: string
  phone: string
  region: string
  detail: string
  isDefault: boolean
}

export type MerchantStatus = 'pending' | 'approved' | 'rejected'

export interface Merchant {
  id: string
  brand: string
  contactName: string
  contactPhone: string
  licenseNo: string
  licenseImage: string
  /** 认证补充信息 */
  legalPerson?: string
  address?: string
  shopName?: string
  categories: string[]
  status: MerchantStatus
  submittedAt: string | null
  reviewedAt: string | null
  reviewNote: string | null
  /** 驳回后可修改重提；每次审核留痕 */
  history: MerchantReviewLog[]
  /** 平台拉黑；逻辑删除，不物理删数据 */
  blacklisted?: boolean
  deletedAt?: string | null
}

export interface MerchantReviewLog {
  at: string
  action: 'submit' | 'approve' | 'reject'
  operator: string
  note: string
}

export interface Category {
  id: string
  name: string
  en: string
  desc: string
}

/** 商品上架状态：草稿 → 待审 → 已批准 → 上架 → 下架（与文档 5.2 一致） */
export type SpuStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'on_sale' | 'off_sale'

export interface SkuSpec {
  power: string
  color?: string
  colorTemp: string
  size: string
  material: string
}

export interface Sku {
  id: string
  spuId: string
  /** 规格组合的可读标签，如 “12W · 3000K · Ø40cm · 铝合金” */
  label: string
  spec: SkuSpec
  /** SKU 展示图 */
  image?: string
}

export interface Spu {
  id: string
  merchantId: string
  title: string
  subtitle: string
  brand: string
  serviceWechatId?: string
  serviceQrImage?: string
  categoryId: string
  space: string
  style: string
  images: string[]
  /** 小程序专用云存储图片；管理端仍用 images 外链预览 */
  miniImages?: string[]
  description: string
  features: string[]
  skus: Sku[]
  status: SpuStatus
  reviewNote: string | null
  createdAt: string
  updatedAt: string
  /** 演示用：热度只看销量，不参与业务规则 */
  sales: number
  /** 管理端排序值，越大越靠前 */
  sort?: number
  /** 平台初始发布价，用于利润率计算 */
  initialPrice?: number
  /** 回收站标记 */
  recycled?: boolean
}

export type OfferStatus = 'draft' | 'pending' | 'active' | 'expired' | 'rejected'

export interface Offer {
  id: string
  spuId: string
  skuId: string
  merchantId: string
  price: number
  stock: number
  unit?: '件' | '个'
  validFrom: string
  validTo: string
  status: OfferStatus
  /** 商家报价备注 */
  note?: string
  /** 报价图片（云文件 ID 或地址） */
  image?: string
  reviewNote: string | null
  submittedAt: string | null
  reviewedAt: string | null
}

/** 前台只在 offer.status === 'active' 且未过期、库存 > 0、商家已通过、商品已上架时展示 */
export interface SellableOfferView {
  offerId: string
  merchantId: string
  merchantName: string
  price: number
  stock: number
  validTo: string
}

export interface SkuSellableView {
  sku: Sku
  offers: SellableOfferView[]
  minPrice: number
  maxPrice: number
  totalStock: number
}

export type OrderStatus =
  | 'pending_payment'
  | 'pending_confirm'
  | 'pending_ship'
  | 'shipped'
  | 'completed'
  | 'cancelled'

export type PaymentMethod = 'wechat' | 'alipay' | 'card'

export interface PaymentRecord {
  method: PaymentMethod
  methodLabel: string
  transactionId: string
  amount: number
  paidAt: string
  /** 演示环境：所有支付均为模拟，不产生真实资金流 */
  sandbox: boolean
}

export interface OrderItem {
  id: string
  spuId: string
  skuId: string
  offerId: string
  merchantId: string
  merchantName: string
  title: string
  image: string
  skuLabel: string
  unitPrice: number
  qty: number
  reviewed: boolean
}

export interface OrderTimelineNode {
  at: string
  status: OrderStatus | 'created' | 'paid'
  text: string
  operator: string
}

export interface AddressSnapshot {
  receiver: string
  phone: string
  region: string
  detail: string
}

export interface Shipment {
  carrier: string
  trackingNo: string
  voucher: string
  shippedAt: string
}

export interface Order {
  id: string
  no: string
  customerId: string
  customerName: string
  merchantId: string
  merchantName: string
  items: OrderItem[]
  amount: number
  address: AddressSnapshot
  status: OrderStatus
  timeline: OrderTimelineNode[]
  ship: Shipment | null
  payment: PaymentRecord | null
  /** 待支付订单的支付截止时间，超时后自动取消并释放库存 */
  payDeadline: string | null
  cancelReason: string | null
  createdAt: string
  updatedAt: string
  /** 客户端幂等键，防止重复提交生成重复订单（NFR-004） */
  clientToken?: string
  customerPhone?: string
  note?: string
  source?: 'admin' | 'customer'
  stockManaged?: boolean
  timeoutEnabled?: boolean
  procurementStatus?: 'unpurchased' | 'purchased'
  procurementReceipt?: string | null
}

export interface Review {
  id: string
  orderId: string
  orderItemId: string
  spuId: string
  customerId: string
  customerName: string
  rating: number
  content: string
  createdAt: string
  status: 'visible' | 'hidden'
  images?: string[]
  videos?: string[]
  reply?: string
  repliedAt?: string
  followUp?: {
    content: string
    images?: string[]
    videos?: string[]
    createdAt: string
  }
}

export interface ImageSearchHit {
  spu: Spu
  sku: SkuSellableView
  similarity: number
  reason: string
}

export interface ApiErrorShape {
  code: string
  message: string
}
