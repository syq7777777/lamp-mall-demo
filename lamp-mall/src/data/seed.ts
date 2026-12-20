import type {
  Address,
  AuditLog,
  Category,
  Merchant,
  Order,
  Offer,
  PaymentMethod,
  PaymentRecord,
  Review,
  Spu,
  Sku,
  User,
} from '../types'
import { friendMerchants, friendOffers, friendSpus, friendUsers } from './friend-seed'
import { friend3Merchants, friend3Offers, friend3Spus, friend3Users } from './friend3-seed'
import { friendGalleryUpdates } from './friend-gallery-updates'
import { productCopy } from './product-copy'

/** 时间辅助：所有演示数据都以“现在”为基准，保证订单时间线看起来是新的 */
const now = Date.now()
export const iso = (offsetDays: number, hour = 10) => {
  const d = new Date(now + offsetDays * 86400000)
  d.setHours(hour, 12, 0, 0)
  return d.toISOString()
}
const day = (offsetDays: number) => iso(offsetDays).slice(0, 10)

export const categories: Category[] = [
  { id: 'pendant', name: '吊灯', en: 'Pendant', desc: '餐桌与岛台上方的主光' },
  { id: 'ceiling', name: '吸顶灯', en: 'Ceiling', desc: '卧室与过道的均匀照明' },
  { id: 'floor', name: '落地灯', en: 'Floor', desc: '客厅一角的氛围光源' },
  { id: 'table', name: '台灯', en: 'Table', desc: '书桌与床头的局部照明' },
  { id: 'wall', name: '壁灯', en: 'Wall', desc: '墙面洗光与阅读辅助' },
  { id: 'spot', name: '射灯 / 筒灯', en: 'Spot', desc: '重点照明与洗墙' },
  { id: 'strip', name: '氛围灯', en: 'Ambient', desc: '灯带与间接光' },
  { id: 'outdoor', name: '户外灯', en: 'Outdoor', desc: '庭院与入户照明' },
]

export const spaces = ['客厅', '卧室', '餐厅', '书房', '厨房', '玄关', '户外']
export const styles = ['现代简约', '北欧', '日式', '中古', '工业', '轻奢']
export const colorTemps = ['2700K', '3000K', '3500K', '4000K']
export const powers = ['6W', '9W', '12W', '18W', '24W', '36W']

export const users: User[] = [
  { id: 'u-cus-1', name: '林小满', phone: '13800000001', role: 'customer' },
  { id: 'u-cus-2', name: '周一鸣', phone: '13800000002', role: 'customer' },
  { id: 'u-cus-3', name: '沈知遥', phone: '13800000003', role: 'customer' },
  { id: 'u-mer-1', name: '灯语家居', phone: '13900000001', role: 'merchant', merchantId: 'm-01' },
  { id: 'u-mer-2', name: '光年照明', phone: '13900000002', role: 'merchant', merchantId: 'm-02' },
  { id: 'u-adm-1', name: '平台审核员 · 周明', phone: '13700000001', role: 'admin' },
]

/** 演示口令；真实系统必须由服务端强哈希存储（NFR-002），前端不落库 */
export const demoPasswords: Record<string, string> = {
  '13800000001': '123456',
  '13800000002': '123456',
  '13900000001': '123456',
  '13700000001': '123456',
}

export const addresses: Address[] = [
  {
    id: 'addr-1',
    customerId: 'u-cus-1',
    receiver: '林小满',
    phone: '13800000001',
    region: '浙江省 杭州市 西湖区',
    detail: '文三路 478 号 华星时代广场 A 座 1203',
    isDefault: true,
  },
  {
    id: 'addr-2',
    customerId: 'u-cus-1',
    receiver: '林小满',
    phone: '13800000001',
    region: '上海市 徐汇区',
    detail: '漕溪北路 88 号 圣爱大厦 21F',
    isDefault: false,
  },
]

const reviewLogApprove = (at: string, note: string) => ({
  at,
  action: 'approve' as const,
  operator: '平台审核员 · A-07',
  note,
})

export const merchants: Merchant[] = [
  {
    id: 'm-01',
    brand: '灯语家居',
    contactName: '沈予',
    contactPhone: '13900000001',
    licenseNo: '91330106MA2B7X5R1K',
    licenseImage: 'business-license',
    categories: ['吊灯', '落地灯', '壁灯', '吸顶灯'],
    status: 'approved',
    submittedAt: iso(-96),
    reviewedAt: iso(-94),
    reviewNote: '资料齐全，主体与营业执照一致，准予入驻。',
    history: [
      { at: iso(-96), action: 'submit', operator: '商家 · 沈予', note: '首次提交入驻资质' },
      reviewLogApprove(iso(-94), '资料齐全，主体与营业执照一致，准予入驻。'),
    ],
  },
  {
    id: 'm-02',
    brand: '光年照明',
    contactName: '陆行',
    contactPhone: '13900000002',
    licenseNo: '91310104MA1FR9T22Q',
    licenseImage: 'business-license',
    categories: ['吊灯', '台灯', '射灯', '氛围灯', '户外灯'],
    status: 'approved',
    submittedAt: iso(-180),
    reviewedAt: iso(-178),
    reviewNote: '品牌授权书在有效期内，通过。',
    history: [
      { at: iso(-180), action: 'submit', operator: '商家 · 陆行', note: '首次提交入驻资质' },
      reviewLogApprove(iso(-178), '品牌授权书在有效期内，通过。'),
    ],
  },
  {
    id: 'm-03',
    brand: '木野灯饰',
    contactName: '闻朝',
    contactPhone: '13900000003',
    licenseNo: '91440300MA5G1K7M3B',
    licenseImage: 'business-license',
    categories: ['台灯', '壁灯'],
    status: 'pending',
    submittedAt: iso(-2),
    reviewedAt: null,
    reviewNote: null,
    history: [{ at: iso(-2), action: 'submit', operator: '商家 · 闻朝', note: '首次提交入驻资质' }],
  },
]

const sku = (
  spuId: string,
  index: number,
  label: string,
  power: string,
  colorTemp: string,
  size: string,
  material: string,
): Sku => ({
  id: `${spuId}-sku-${index}`,
  spuId,
  label,
  spec: { power, colorTemp, size, material },
})

interface SeedProduct {
  id: string
  merchantId: string
  title: string
  subtitle: string
  brand: string
  categoryId: string
  space: string
  style: string
  image: string
  description: string
  features: string[]
  specs: [string, string, string, string][]
  basePrice: number[]
  baseStock: number[]
  status: Spu['status']
  sales: number
  /** 参与报价的商家及其系数（1 = 基准价） */
  offersFrom?: [string, number][]
}

const seedProducts: SeedProduct[] = [
  {
    id: 'spu-01',
    merchantId: 'm-01',
    title: '极简锥形吊灯 · 哑光黑',
    subtitle: 'Ø40 / Ø50 口径可选，铝旋压成型灯罩',
    brand: '灯语 LUMIERE',
    categoryId: 'pendant',
    space: '餐厅',
    style: '现代简约',
    image: 'pendant-cone',
    description:
      '一体旋压铝灯罩，内壁做亚光白处理，光线经二次反射后柔和下照，适合 1.4–1.8m 餐桌或中岛。吊线长度可在 30–150cm 之间无级调节。',
    features: ['铝旋压一体成型，无焊缝', '内壁漫反射，防眩光 UGR<16', '三芯编织吊线，长度可调', '适配 E27 或集成 LED 模组'],
    specs: [
      ['12W', '3000K', 'Ø40cm', '铝合金'],
      ['18W', '3000K', 'Ø50cm', '铝合金'],
      ['18W', '4000K', 'Ø50cm', '铝合金'],
    ],
    basePrice: [659, 899, 929],
    baseStock: [36, 24, 12],
    status: 'on_sale',
    sales: 218,
    offersFrom: [
      ['m-01', 1],
      ['m-02', 1.06],
    ],
  },
  {
    id: 'spu-02',
    merchantId: 'm-02',
    title: '玻璃球吊灯 · 三头错落',
    subtitle: '手工吹制玻璃，三种球径组合',
    brand: '光年 LIGHTYEAR',
    categoryId: 'pendant',
    space: '餐厅',
    style: '轻奢',
    image: 'pendant-globe',
    description:
      '手工吹制奶白玻璃球，灯体表面略带气泡肌理，点亮后呈暖白色光团。三头高度独立可调，适合 2–3 米挑高空间。',
    features: ['手工吹制玻璃，个体略有差异', '三头独立调节高度', '铜质吊线，抗氧化处理', '2700K 暖光更贴身'],
    specs: [
      ['9W ×3', '2700K', 'Ø45cm 组合', '玻璃 + 铜'],
      ['12W ×3', '3000K', 'Ø55cm 组合', '玻璃 + 铜'],
    ],
    basePrice: [1299, 1599],
    baseStock: [18, 9],
    status: 'on_sale',
    sales: 96,
    offersFrom: [['m-02', 1]],
  },
  {
    id: 'spu-03',
    merchantId: 'm-01',
    title: '线性餐厅吊灯 · 黄铜',
    subtitle: '一字型长灯，桌面均匀布光',
    brand: '灯语 LUMIERE',
    categoryId: 'pendant',
    space: '餐厅',
    style: '中古',
    image: 'pendant-linear',
    description: '1.2m 一字型灯体，三只玻璃灯球均布，适合长餐桌。黄铜色电镀层做了防指纹处理，日常只需干布擦拭。',
    features: ['1.2m 长灯体，覆盖 6–8 人餐桌', '黄铜电镀，防指纹', '三只玻璃灯球可单独更换', '标配 1.5m 吊线'],
    specs: [
      ['8W ×3', '3000K', '120cm', '黄铜 + 玻璃'],
      ['10W ×3', '3000K', '150cm', '黄铜 + 玻璃'],
    ],
    basePrice: [1880, 2280],
    baseStock: [15, 8],
    status: 'on_sale',
    sales: 54,
    offersFrom: [['m-01', 1]],
  },
  {
    id: 'spu-04',
    merchantId: 'm-02',
    title: '环形吊灯 · 悬浮光圈',
    subtitle: 'Ø80 大环，客厅挑高适用',
    brand: '光年 LIGHTYEAR',
    categoryId: 'pendant',
    space: '客厅',
    style: '现代简约',
    image: 'pendant-ring',
    description: '一体弯折铝环，侧发光设计，从任何角度看都是一条干净的光线。适合挑高客厅与楼梯间。',
    features: ['侧发光铝环，无频闪驱动', 'Ø80 / Ø100 可选', '钢索吊装，可调 1–3m', '显色指数 Ra95'],
    specs: [
      ['36W', '4000K', 'Ø80cm', '铝合金'],
      ['48W', '4000K', 'Ø100cm', '铝合金'],
    ],
    basePrice: [2380, 2980],
    baseStock: [7, 4],
    status: 'on_sale',
    sales: 31,
    offersFrom: [['m-02', 1]],
  },
  {
    id: 'spu-05',
    merchantId: 'm-01',
    title: '弧形落地灯 · 悬臂阅读灯',
    subtitle: '大理石底座，长臂伸至沙发上方',
    brand: '灯语 LUMIERE',
    categoryId: 'floor',
    space: '客厅',
    style: '现代简约',
    image: 'floor-arc',
    description: '2.1m 长臂可伸到沙发中央，灯头可 360° 转向。底座为 20kg 天然大理石，压得住重心。',
    features: ['大理石配重底座', '灯头 360° 可调', '脚踏开关，线长 2.8m', '适配 E27 大螺口'],
    specs: [
      ['12W', '3000K', '高 210cm', '钢 + 大理石'],
      ['18W', '3000K', '高 210cm', '钢 + 大理石'],
    ],
    basePrice: [1180, 1480],
    baseStock: [22, 14],
    status: 'on_sale',
    sales: 143,
    offersFrom: [
      ['m-01', 1],
      ['m-02', 0.97],
    ],
  },
  {
    id: 'spu-06',
    merchantId: 'm-01',
    title: '布艺落地灯 · 米白鼓形',
    subtitle: '柔光布罩，卧室床边不刺眼',
    brand: '灯语 LUMIERE',
    categoryId: 'floor',
    space: '卧室',
    style: '北欧',
    image: 'floor-drum',
    description: '亚麻混纺灯罩，透光均匀，暖光从布纹里透出来。钢制灯杆做哑光米白喷涂，和浅色床品很搭。',
    features: ['亚麻混纺灯罩，可拆洗', '三档触控调光', '哑光喷涂灯杆', '整灯高度 158cm'],
    specs: [
      ['9W', '2700K', '高 158cm', '布艺 + 钢'],
      ['12W', '3000K', '高 158cm', '布艺 + 钢'],
    ],
    basePrice: [520, 620],
    baseStock: [40, 30],
    status: 'on_sale',
    sales: 187,
    offersFrom: [['m-01', 1]],
  },
  {
    id: 'spu-07',
    merchantId: 'm-02',
    title: '蘑菇台灯 · 奶油黄',
    subtitle: '床头与书桌的小体积主光',
    brand: '光年 LIGHTYEAR',
    categoryId: 'table',
    space: '卧室',
    style: '中古',
    image: 'table-mushroom',
    description: '一体注塑灯罩，光线从罩底均匀洒出。触控三档，最低一档适合起夜。',
    features: ['触控三档调光', 'Type-C 供电，可接充电宝', '灯罩可拆洗', '底座防滑硅胶'],
    specs: [
      ['6W', '2700K', 'Ø26cm', '注塑 + 金属'],
      ['9W', '3000K', 'Ø30cm', '注塑 + 金属'],
    ],
    basePrice: [329, 399],
    baseStock: [80, 60],
    status: 'on_sale',
    sales: 402,
    offersFrom: [
      ['m-02', 1],
      ['m-01', 1.05],
    ],
  },
  {
    id: 'spu-08',
    merchantId: 'm-01',
    title: '双头壁灯 · 阅读壁灯',
    subtitle: '床头两侧可独立开合',
    brand: '灯语 LUMIERE',
    categoryId: 'wall',
    space: '卧室',
    style: '日式',
    image: 'wall-sconce',
    description: '两只可旋转灯头，睡前阅读只开一侧，不打扰同床的人。暗装电盒，线不外露。',
    features: ['双灯头独立开关', '灯头上下 90° 调节', '暗装接线，线不外露', '阻燃 ABS 灯体'],
    specs: [
      ['6W ×2', '3000K', '宽 42cm', 'ABS + 铝'],
      ['9W ×2', '3000K', '宽 52cm', 'ABS + 铝'],
    ],
    basePrice: [369, 429],
    baseStock: [25, 18],
    status: 'on_sale',
    sales: 76,
    offersFrom: [['m-01', 1]],
  },
  {
    id: 'spu-09',
    merchantId: 'm-02',
    title: '轨道射灯 · 三头套装',
    subtitle: '重点照明，洗墙与打画',
    brand: '光年 LIGHTYEAR',
    categoryId: 'spot',
    space: '客厅',
    style: '工业',
    image: 'track-spot',
    description: '1m 轨道 + 三只可调射灯，24° 窄光束适合打画、打柜体。驱动内置，不占吊顶空间。',
    features: ['24° 窄光束，3 只可独立调角', '内置驱动，无需外置电源', 'Ra90 高显色', '轨道可拼接延长'],
    specs: [
      ['9W ×3', '3000K', '1m 轨道', '铝合金'],
      ['12W ×3', '3500K', '1m 轨道', '铝合金'],
    ],
    basePrice: [780, 890],
    baseStock: [19, 11],
    status: 'on_sale',
    sales: 88,
    offersFrom: [['m-02', 1]],
  },
  {
    id: 'spu-10',
    merchantId: 'm-01',
    title: '超薄吸顶灯 · 三色调光',
    subtitle: '卧室主灯，厚 2.8cm',
    brand: '灯语 LUMIERE',
    categoryId: 'ceiling',
    space: '卧室',
    style: '现代简约',
    image: 'ceiling-flush',
    description: '超薄灯体贴顶安装，不压层高。三色调光，遥控切换 3000K/4000K/5700K。',
    features: ['厚度仅 2.8cm', '三色调光 + 无极调亮度', '防蚊虫密封设计', 'Ra85 显色'],
    specs: [
      ['24W', '3000-5700K', 'Ø45cm', 'ABS + 亚克力'],
      ['36W', '3000-5700K', 'Ø60cm', 'ABS + 亚克力'],
    ],
    basePrice: [299, 399],
    baseStock: [64, 42],
    status: 'on_sale',
    sales: 512,
    offersFrom: [
      ['m-01', 1],
      ['m-02', 1.03],
    ],
  },
  {
    id: 'spu-11',
    merchantId: 'm-02',
    title: '氛围灯带 · 5m 可裁剪',
    subtitle: '柜下与床头背景的间接光',
    brand: '光年 LIGHTYEAR',
    categoryId: 'strip',
    space: '客厅',
    style: '现代简约',
    image: 'strip-light',
    description: '5m 灯带带背胶，可沿柜体裁剪。2700K 暖光，显色 Ra90，适合做柜下与床头的间接照明。',
    features: ['5m 长度，每 5cm 可裁剪', '3M 背胶，自带卡扣', '24V 安全电压', 'Ra90 高显色'],
    specs: [
      ['12W/m', '2700K', '5m', '硅胶 + 铜箔'],
      ['9W/m', '3000K', '5m', '硅胶 + 铜箔'],
    ],
    basePrice: [189, 239],
    baseStock: [120, 96],
    status: 'on_sale',
    sales: 356,
    offersFrom: [['m-02', 1]],
  },
  {
    id: 'spu-12',
    merchantId: 'm-02',
    title: '庭院柱灯 · 户外防水',
    subtitle: '入户小径两侧的引导光',
    brand: '光年 LIGHTYEAR',
    categoryId: 'outdoor',
    space: '户外',
    style: '现代简约',
    image: 'bollard',
    description: '压铸铝灯体，IP65 防水，适合入户小径。顶部玻璃罩做磨砂处理，光不刺眼。',
    features: ['IP65 防水防尘', '压铸铝灯体，抗腐蚀喷涂', '埋地线长 1.2m', '附赠安装膨胀螺栓'],
    specs: [
      ['9W', '3000K', '高 60cm', '压铸铝'],
      ['12W', '3000K', '高 80cm', '压铸铝'],
    ],
    basePrice: [459, 559],
    baseStock: [28, 16],
    status: 'off_sale',
    sales: 42,
    offersFrom: [['m-02', 1]],
  },
]

/** 商家端的“进行中”样本：草稿 / 待审 / 已批准未上架 */
const extraMerchantProducts: SeedProduct[] = [
  {
    id: 'spu-13',
    merchantId: 'm-01',
    title: '藤编吊灯 · 手工编织',
    subtitle: '客厅与民宿场景的季节款',
    brand: '灯语 LUMIERE',
    categoryId: 'pendant',
    space: '客厅',
    style: '日式',
    image: 'pendant-cone',
    description: '手工藤编灯罩，光线从缝隙里透出来，形成细碎的影子。',
    features: ['手工藤编，个体略有差异', 'E27 灯头，可换灯泡', '吊线 1.5m'],
    specs: [
      ['12W', '3000K', 'Ø45cm', '藤编'],
      ['18W', '3000K', 'Ø55cm', '藤编'],
    ],
    basePrice: [720, 880],
    baseStock: [10, 6],
    status: 'draft',
    sales: 0,
  },
  {
    id: 'spu-14',
    merchantId: 'm-01',
    title: '黄铜壁灯 · 单头',
    subtitle: '玄关与走廊的洗墙灯',
    brand: '灯语 LUMIERE',
    categoryId: 'wall',
    space: '玄关',
    style: '中古',
    image: 'wall-sconce',
    description: '半圆黄铜灯罩，光线向上洗墙，形成柔和的弧形光斑。',
    features: ['实心黄铜，自然氧化', '上照式洗墙', '暗装接线'],
    specs: [
      ['6W', '2700K', 'Ø18cm', '黄铜'],
      ['9W', '2700K', 'Ø22cm', '黄铜'],
    ],
    basePrice: [420, 520],
    baseStock: [30, 20],
    status: 'pending',
    sales: 0,
  },
  {
    id: 'spu-15',
    merchantId: 'm-01',
    title: '书房台灯 · 长臂读写',
    subtitle: '已批准，等待上架',
    brand: '灯语 LUMIERE',
    categoryId: 'table',
    space: '书房',
    style: '工业',
    image: 'floor-arc',
    description: '双臂长臂台灯，灯头可自由定位，适合绘图与阅读。',
    features: ['双臂关节可调', 'Ra95 高显色', '无频闪驱动'],
    specs: [
      ['9W', '4000K', '臂长 60cm', '钢'],
      ['12W', '4000K', '臂长 60cm', '钢'],
    ],
    basePrice: [540, 640],
    baseStock: [20, 12],
    status: 'approved',
    sales: 0,
  },
]

export const spus: Spu[] = []
export const offers: Offer[] = []

const statusToOfferStatus: Record<string, Offer['status']> = {
  on_sale: 'active',
  off_sale: 'active',
  approved: 'draft',
  pending: 'draft',
  draft: 'draft',
  rejected: 'draft',
}

const build = (p: SeedProduct) => {
  const skus: Sku[] = p.specs.map((s, i) => sku(p.id, i + 1, s.join(' · '), s[0], s[1], s[2], s[3]))
  spus.push({
    id: p.id,
    merchantId: p.merchantId,
    title: p.title,
    subtitle: p.subtitle,
    brand: p.brand,
    categoryId: p.categoryId,
    space: p.space,
    style: p.style,
    images: [`/img/${p.image}.svg`],
    description: p.description,
    features: p.features,
    skus,
    initialPrice: p.basePrice[0],
    status: p.status,
    reviewNote: p.status === 'approved' || p.status === 'on_sale' ? '图片清晰，参数完整，准予上架。' : null,
    createdAt: iso(-60, 9),
    updatedAt: iso(-5, 16),
    sales: p.sales,
  })

  const from = p.offersFrom ?? [[p.merchantId, 1]]
  skus.forEach((s, i) => {
    from.forEach(([merchantId, factor], k) => {
      const price = Math.round((p.basePrice[i] * factor) / 10) * 10 - 1
      offers.push({
        id: `offer-${p.id}-${i + 1}-${k + 1}`,
        spuId: p.id,
        skuId: s.id,
        merchantId,
        price,
        stock: Math.max(0, p.baseStock[i] - k * 3),
        validFrom: day(-20),
        validTo: day(45),
        status: statusToOfferStatus[p.status] ?? 'draft',
        reviewNote: null,
        submittedAt: iso(-8),
        reviewedAt: iso(-6),
      })
    })
  })
}

;[...seedProducts, ...extraMerchantProducts].forEach(build)

/** 各履约阶段的演示订单 */
const mkItem = (
  spuId: string,
  skuIndex: number,
  merchantId: string,
  price: number,
  qty: number,
  reviewed = false,
) => {
  const spu = spus.find((s) => s.id === spuId)!
  const sku = spu.skus[skuIndex]
  const merchant = merchants.find((m) => m.id === merchantId)!
  const offer = offers.find((o) => o.spuId === spuId && o.skuId === sku.id && o.merchantId === merchantId)!
  return {
    id: `item-${spuId}-${skuIndex}-${merchantId}`,
    spuId,
    skuId: sku.id,
    offerId: offer?.id ?? `offer-${spuId}-${skuIndex + 1}-1`,
    merchantId,
    merchantName: merchant.brand,
    title: spu.title,
    image: spu.images[0],
    skuLabel: sku.label,
    unitPrice: price,
    qty,
    reviewed,
  }
}

const addrSnapshot = {
  receiver: '林小满',
  phone: '13800000001',
  region: '浙江省 杭州市 西湖区',
  detail: '文三路 478 号 华星时代广场 A 座 1203',
}

const orderBase = {
  customerId: 'u-cus-1',
  customerName: '林小满',
  address: addrSnapshot,
}

const paymentMethods: Record<PaymentMethod, string> = {
  wechat: '微信支付',
  alipay: '支付宝',
  card: '银行卡',
}

const mkPayment = (method: PaymentMethod, amount: number, paidAt: string): PaymentRecord => ({
  method,
  methodLabel: paymentMethods[method],
  transactionId: `PAY${paidAt.replace(/\D/g, '').slice(2, 14)}${Math.floor(Math.random() * 90 + 10)}`,
  amount,
  paidAt,
  sandbox: true,
})

const minutesFromNow = (minutes: number) => new Date(now + minutes * 60000).toISOString()

export const orders: Order[] = [
  {
    ...orderBase,
    id: 'ord-1001',
    no: 'LM202610280001',
    merchantId: 'm-01',
    merchantName: '灯语家居',
    items: [mkItem('spu-01', 1, 'm-01', 897, 1), mkItem('spu-06', 0, 'm-01', 519, 2)],
    amount: 897 + 519 * 2,
    status: 'shipped',
    payment: mkPayment('wechat', 1935, iso(-4, 20)),
    payDeadline: null,
    timeline: [
      { at: iso(-4, 20), status: 'created', text: '提交订单，等待支付', operator: '顾客' },
      { at: iso(-4, 20), status: 'paid', text: '支付成功，等待商家确认', operator: '微信支付' },
      { at: iso(-3, 9), status: 'pending_ship', text: '商家确认订单，准备发货', operator: '灯语家居' },
      { at: iso(-2, 14), status: 'shipped', text: '商家已发货，顺丰 SF1483920011223', operator: '灯语家居' },
    ],
    ship: {
      carrier: '顺丰速运',
      trackingNo: 'SF1483920011223',
      voucher: '发货凭证 · 顺丰电子面单截图',
      shippedAt: iso(-2, 14),
    },
    cancelReason: null,
    createdAt: iso(-4, 20),
    updatedAt: iso(-2, 14),
  },
  {
    ...orderBase,
    id: 'ord-1002',
    no: 'LM202610270002',
    merchantId: 'm-01',
    merchantName: '灯语家居',
    items: [mkItem('spu-05', 0, 'm-01', 1179, 1)],
    amount: 1179,
    status: 'pending_ship',
    payment: mkPayment('alipay', 1179, iso(-2, 11)),
    payDeadline: null,
    timeline: [
      { at: iso(-2, 11), status: 'created', text: '提交订单，等待支付', operator: '顾客' },
      { at: iso(-2, 11), status: 'paid', text: '支付成功，等待商家确认', operator: '支付宝' },
      { at: iso(-1, 10), status: 'pending_ship', text: '商家确认订单，准备发货', operator: '灯语家居' },
    ],
    ship: null,
    cancelReason: null,
    createdAt: iso(-2, 11),
    updatedAt: iso(-1, 10),
  },
  {
    ...orderBase,
    id: 'ord-1003',
    no: 'LM202610200003',
    merchantId: 'm-01',
    merchantName: '灯语家居',
    items: [mkItem('spu-10', 0, 'm-01', 299, 1, true), mkItem('spu-08', 0, 'm-01', 369, 1, true)],
    amount: 668,
    status: 'completed',
    payment: mkPayment('wechat', 668, iso(-9, 19)),
    payDeadline: null,
    timeline: [
      { at: iso(-9, 19), status: 'created', text: '提交订单，等待支付', operator: '顾客' },
      { at: iso(-9, 19), status: 'paid', text: '支付成功，等待商家确认', operator: '微信支付' },
      { at: iso(-8, 9), status: 'pending_ship', text: '商家确认订单，准备发货', operator: '灯语家居' },
      { at: iso(-7, 15), status: 'shipped', text: '商家已发货，中通 ZT9920031145', operator: '灯语家居' },
      { at: iso(-5, 18), status: 'completed', text: '顾客确认收货，订单完成', operator: '顾客' },
    ],
    ship: {
      carrier: '中通快递',
      trackingNo: 'ZT9920031145',
      voucher: '发货凭证 · 中通面单截图',
      shippedAt: iso(-7, 15),
    },
    cancelReason: null,
    createdAt: iso(-9, 19),
    updatedAt: iso(-5, 18),
  },
  {
    ...orderBase,
    id: 'ord-1004',
    no: 'LM202610240004',
    merchantId: 'm-01',
    merchantName: '灯语家居',
    items: [mkItem('spu-03', 0, 'm-01', 1879, 1)],
    amount: 1879,
    status: 'cancelled',
    payment: null,
    payDeadline: iso(-5, 12),
    timeline: [
      { at: iso(-5, 12), status: 'created', text: '提交订单，等待支付', operator: '顾客' },
      { at: iso(-5, 12), status: 'cancelled', text: '支付超时，订单自动取消，库存已释放', operator: '系统' },
    ],
    ship: null,
    cancelReason: '支付超时，订单自动取消，库存已释放',
    createdAt: iso(-5, 12),
    updatedAt: iso(-5, 12),
  },
  {
    ...orderBase,
    id: 'ord-1005',
    no: 'LM202610290005',
    merchantId: 'm-01',
    merchantName: '灯语家居',
    items: [mkItem('spu-07', 0, 'm-01', 349, 1)],
    amount: 349,
    status: 'pending_payment',
    payment: null,
    payDeadline: minutesFromNow(12),
    timeline: [{ at: minutesFromNow(-3), status: 'created', text: '提交订单，等待支付', operator: '顾客' }],
    ship: null,
    cancelReason: null,
    createdAt: minutesFromNow(-3),
    updatedAt: minutesFromNow(-3),
  },
]

export const reviews: Review[] = [
  {
    id: 'rev-1',
    orderId: 'ord-1003',
    orderItemId: 'item-spu-10-0-m-01',
    spuId: 'spu-10',
    customerId: 'u-cus-1',
    customerName: '林小满',
    rating: 5,
    content: '灯体真的很薄，卧室层高只有 2.6m 也不压抑，遥控切暖光很顺。',
    createdAt: iso(-4, 10),
    status: 'visible',
  },
  {
    id: 'rev-2',
    orderId: 'ord-1003',
    orderItemId: 'item-spu-08-0-m-01',
    spuId: 'spu-08',
    customerId: 'u-cus-1',
    customerName: '林小满',
    rating: 4,
    content: '两侧独立开关很实用，就是安装需要预留暗盒，装修时要注意。',
    createdAt: iso(-3, 9),
    status: 'visible',
  },
]

/** 待审核报价样本：spu-15 已批准但未上架，商家提交了两条 SKU 报价等待平台审核 */
offers
  .filter((o) => o.spuId === 'spu-15' && o.merchantId === 'm-01')
  .forEach((o) => {
    o.status = 'pending'
    o.submittedAt = iso(-1, 15)
    o.reviewedAt = null
    o.reviewNote = null
  })

const adminName = '平台审核员 · 周明'

export const auditLogs: AuditLog[] = [
  {
    id: 'log-1',
    at: iso(-94, 11),
    operatorId: 'u-adm-1',
    operatorName: adminName,
    action: '通过商家资质',
    targetType: 'merchant',
    targetId: 'm-01',
    targetLabel: '灯语家居',
    before: '待审核',
    after: '已通过',
    note: '资料齐全，主体与营业执照一致，准予入驻。',
  },
  {
    id: 'log-2',
    at: iso(-178, 10),
    operatorId: 'u-adm-1',
    operatorName: adminName,
    action: '通过商家资质',
    targetType: 'merchant',
    targetId: 'm-02',
    targetLabel: '光年照明',
    before: '待审核',
    after: '已通过',
    note: '品牌授权书在有效期内，通过。',
  },
  {
    id: 'log-3',
    at: iso(-60, 16),
    operatorId: 'u-adm-1',
    operatorName: adminName,
    action: '通过商品审核',
    targetType: 'product',
    targetId: 'spu-01',
    targetLabel: '极简锥形吊灯 · 哑光黑',
    before: '待审核',
    after: '已批准',
    note: '主图清晰、参数完整，准予上架。',
  },
  {
    id: 'log-4',
    at: iso(-12, 14),
    operatorId: 'u-adm-1',
    operatorName: adminName,
    action: '驳回商品审核',
    targetType: 'product',
    targetId: 'spu-14',
    targetLabel: '黄铜壁灯 · 单头',
    before: '待审核',
    after: '已驳回',
    note: '主图尺寸不足 800×800，且缺少安装方式说明，请补充后重提。',
  },
  {
    id: 'log-5',
    at: iso(-6, 9),
    operatorId: 'u-adm-1',
    operatorName: adminName,
    action: '通过报价审核',
    targetType: 'offer',
    targetId: 'offer-spu-01-1-1',
    targetLabel: '极简锥形吊灯 · 哑光黑 / 12W · 3000K · Ø40cm · 铝合金',
    before: '待审核',
    after: '生效',
    note: '价格与库存合理。',
  },
]


// 朋友数据库导入的 20 个商品，按类别分到 3 个新增商家。
merchants.push(...friendMerchants)
users.push(...friendUsers)
spus.push(...friendSpus)
offers.push(...friendOffers)
friendUsers.forEach((user) => { demoPasswords[user.phone] = '123456' })
spus.forEach((spu) => {
  const update = friendGalleryUpdates[spu.id]
  if (!update) return
  spu.images = update.images
  if (update.title) spu.title = update.title
  if (update.subtitle) spu.subtitle = update.subtitle
  spu.description = update.description
  spu.features = update.features
})

spus.forEach((spu) => {
  const copy = productCopy[spu.id]
  if (!copy) return
  if (copy.title) spu.title = copy.title
  spu.description = copy.description
  spu.features = copy.features
})

merchants.push(...friend3Merchants)
users.push(...friend3Users)
spus.push(...friend3Spus)
offers.push(...friend3Offers)
friend3Users.forEach((user) => { demoPasswords[user.phone] = '123456' })
for (const id of ['spu-t53', 'spu-t78', 'spu-t95', 'spu-t96']) {
  for (let i = spus.length - 1; i >= 0; i--) if (spus[i].id === id) spus.splice(i, 1)
  for (let i = offers.length - 1; i >= 0; i--) if (offers[i].spuId === id) offers.splice(i, 1)
}
