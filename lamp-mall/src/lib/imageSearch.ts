/**
 * 以图搜图 —— 浏览器本地“颜色 + 纹理”可解释基线。
 *
 * 说明（与需求文档 6.2 对应）：
 * - 离线侧：商品主图在首次进入图搜页时抽取特征并缓存在内存（真实系统应在服务端建索引）。
 * - 在线侧：上传图校验 → 特征抽取 → 余弦相似度召回 → 业务过滤（候选池已限定可售 SKU）→ Top-K。
 * - 这是可解释的轻量基线，不是深度视觉嵌入；候选结果定位为“相似参考”，不承诺同款。
 * - 换成后端图搜接口时，只需把 searchByImage 的实现替换为一次 POST，页面无需改动。
 */

export const MAX_UPLOAD_MB = 8
export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']

export interface FeatureVector {
  /** 3 通道 × 8 档颜色直方图，已归一化 */
  color: number[]
  /** 4×4 网格的边缘强度，已归一化 */
  texture: number[]
  /** 6×6 低分辨率亮度布局（去均值），用于区分灯具轮廓与明暗结构 */
  layout: number[]
  /** 平均亮度（0–1），仅用于可解释文案 */
  brightness: number
}

const SIZE = 48
const BINS = 8
const GRID = 4
const LAYOUT = 6

const canvasOf = (img: HTMLImageElement) => {
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('当前浏览器不支持 canvas 2d')
  ctx.drawImage(img, 0, 0, SIZE, SIZE)
  return ctx.getImageData(0, 0, SIZE, SIZE).data
}

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('图片解码失败'))
    img.src = src
  })

export const featureFromPixels = (data: Uint8ClampedArray): FeatureVector => {
  const color = new Array(3 * BINS).fill(0)
  const gray = new Float32Array(SIZE * SIZE)
  let totalBrightness = 0
  let litPixels = 0

  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const lum = 0.299 * r + 0.587 * g + 0.114 * b
    // 忽略深色背景像素：商品图都是深底棚拍，背景会把颜色直方图拉向一致
    if (lum > 48) {
      const binR = Math.min(BINS - 1, Math.floor((r / 256) * BINS))
      const binG = Math.min(BINS - 1, Math.floor((g / 256) * BINS))
      const binB = Math.min(BINS - 1, Math.floor((b / 256) * BINS))
      color[binR] += 1
      color[BINS + binG] += 1
      color[BINS * 2 + binB] += 1
      litPixels += 1
    }
    gray[p] = lum
    totalBrightness += lum
  }
  const colorBase = litPixels || 1
  for (let i = 0; i < color.length; i += 1) color[i] /= colorBase

  const cell = SIZE / GRID
  const texture = new Array(GRID * GRID).fill(0)
  for (let y = 1; y < SIZE - 1; y += 1) {
    for (let x = 1; x < SIZE - 1; x += 1) {
      const i = y * SIZE + x
      const gx = Math.abs(gray[i + 1] - gray[i - 1])
      const gy = Math.abs(gray[i + SIZE] - gray[i - SIZE])
      texture[Math.floor(y / cell) * GRID + Math.floor(x / cell)] += gx + gy
    }
  }
  const tSum = texture.reduce((a, b) => a + b, 0) || 1
  for (let i = 0; i < texture.length; i += 1) texture[i] /= tSum

  // 低分辨率亮度布局：把 48×48 缩成 6×6，再减去均值，只比较“形状结构”而非整体亮度
  const layoutCell = SIZE / LAYOUT
  const layout = new Array(LAYOUT * LAYOUT).fill(0)
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      layout[Math.floor(y / layoutCell) * LAYOUT + Math.floor(x / layoutCell)] += gray[y * SIZE + x]
    }
  }
  const layoutMean = layout.reduce((a, b) => a + b, 0) / layout.length
  for (let i = 0; i < layout.length; i += 1) layout[i] = layout[i] / (layoutCell * layoutCell) - layoutMean

  return {
    color,
    texture,
    layout,
    brightness: totalBrightness / (data.length / 4) / 255,
  }
}

export const extractFromFile = async (file: File): Promise<{ feature: FeatureVector; preview: string }> => {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    throw new Error('仅支持 JPG / PNG / WebP / GIF 格式，请换一张图片')
  }
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
    throw new Error(`图片大小不能超过 ${MAX_UPLOAD_MB}MB`)
  }
  const url = URL.createObjectURL(file)
  try {
    const img = await loadImage(url)
    const feature = featureFromPixels(canvasOf(img))
    return { feature, preview: url }
  } catch {
    URL.revokeObjectURL(url)
    throw new Error('图片无法解码，可能已损坏，请换一张试试')
  }
}

const urlCache = new Map<string, FeatureVector>()

export const extractFromUrl = async (url: string): Promise<FeatureVector> => {
  const cached = urlCache.get(url)
  if (cached) return cached
  const img = await loadImage(url)
  const feature = featureFromPixels(canvasOf(img))
  urlCache.set(url, feature)
  return feature
}

const cosine = (a: number[], b: number[]) => {
  let dot = 0
  let na = 0
  let nb = 0
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i]
    na += a[i] * a[i]
    nb += b[i] * b[i]
  }
  if (!na || !nb) return 0
  return dot / (Math.sqrt(na) * Math.sqrt(nb))
}

export interface MatchResult {
  score: number
  colorSim: number
  textureSim: number
  layoutSim: number
  reason: string
}

export const compareFeatures = (query: FeatureVector, candidate: FeatureVector): MatchResult => {
  const colorSim = cosine(query.color, candidate.color)
  const textureSim = cosine(query.texture, candidate.texture)
  const layoutSim = cosine(query.layout, candidate.layout)
  const brightnessGap = Math.abs(query.brightness - candidate.brightness)
  const base = colorSim * 0.34 + textureSim * 0.28 + layoutSim * 0.38 - brightnessGap * 0.12
  const score = Math.max(0.2, Math.min(0.995, base))

  const colorText = colorSim > 0.97 ? '色调高度接近' : colorSim > 0.85 ? '色调接近' : '色调差异明显'
  const textureText =
    layoutSim > 0.85 ? '轮廓结构接近' : layoutSim > 0.6 ? '轮廓结构部分相似' : '轮廓结构差异较大'
  const brightnessText =
    brightnessGap < 0.08 ? '明暗分布一致' : query.brightness > candidate.brightness ? '原图整体更亮' : '原图整体更暗'
  return {
    score,
    colorSim,
    textureSim,
    layoutSim,
    reason: `${colorText} · ${textureText} · ${brightnessText}`,
  }
}
