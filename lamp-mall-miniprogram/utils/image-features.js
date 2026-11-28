const SIZE = 48
const BINS = 8
const GRID = 4
const LAYOUT = 6

function featureFromPixels(data) {
  const color = new Array(3 * BINS).fill(0)
  const gray = new Array(SIZE * SIZE).fill(0)
  let totalBrightness = 0
  let litPixels = 0

  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const lum = 0.299 * r + 0.587 * g + 0.114 * b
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

  const lc = SIZE / LAYOUT
  const layout = new Array(LAYOUT * LAYOUT).fill(0)
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      layout[Math.floor(y / lc) * LAYOUT + Math.floor(x / lc)] += gray[y * SIZE + x]
    }
  }
  const layoutMean = layout.reduce((a, b) => a + b, 0) / layout.length
  for (let i = 0; i < layout.length; i += 1) {
    layout[i] = layout[i] / (lc * lc) - layoutMean
  }

  return {
    color,
    texture,
    layout,
    brightness: totalBrightness / (data.length / 4) / 255,
  }
}

function cosine(a, b) {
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

function compare(query, candidate) {
  const colorSim = cosine(query.color, candidate.color)
  const textureSim = cosine(query.texture, candidate.texture)
  const layoutSim = cosine(query.layout, candidate.layout)
  const brightnessGap = Math.abs(query.brightness - candidate.brightness)
  const base = colorSim * 0.34 + textureSim * 0.28 + layoutSim * 0.38 - brightnessGap * 0.12
  const score = Math.max(0.2, Math.min(0.995, base))
  const colorText = colorSim > 0.97 ? '色调高度接近' : colorSim > 0.85 ? '色调接近' : '色调差异明显'
  const textureText = layoutSim > 0.85 ? '轮廓结构接近' : layoutSim > 0.6 ? '轮廓结构部分相似' : '轮廓结构差异较大'
  const brightnessText =
    brightnessGap < 0.08 ? '明暗分布一致' : query.brightness > candidate.brightness ? '原图整体更亮' : '原图整体更暗'
  return {
    score,
    reason: colorText + ' · ' + textureText + ' · ' + brightnessText,
  }
}

module.exports = { featureFromPixels, compare }
