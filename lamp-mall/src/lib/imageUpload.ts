const MAX_MB = 8
const MAX_EDGE = 1280
const QUALITY = 0.82

const readAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('读取图片失败'))
    reader.readAsDataURL(file)
  })

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('图片解码失败，请换一张'))
    img.src = src
  })

/**
 * 商家上传图片：前端校验类型/大小，缩放到最长边 1280px 后再转 base64。
 * 演示项目直接存 localStorage，压缩是为了控制体积；真实系统应上传到对象存储并只存 URL。
 */
export const fileToDataUrl = async (file: File): Promise<string> => {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
    throw new Error('仅支持 JPG / PNG / WebP 图片')
  }
  if (file.size > MAX_MB * 1024 * 1024) {
    throw new Error(`单张图片不能超过 ${MAX_MB}MB`)
  }

  const raw = await readAsDataUrl(file)
  const img = await loadImage(raw)
  const scale = Math.min(1, MAX_EDGE / Math.max(img.width, img.height))
  const width = Math.max(1, Math.round(img.width * scale))
  const height = Math.max(1, Math.round(img.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('当前浏览器不支持图片处理')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(img, 0, 0, width, height)
  return canvas.toDataURL('image/jpeg', QUALITY)
}
