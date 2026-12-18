const MAX_IMAGE_BYTES = 1024 * 1024
const MAX_JOB_AGE_MS = 60000

function decodeImage(value) {
  const base64 = String(value || '').replace(/^data:image\/[\w+-]+;base64,/, '')
  if (!base64 || base64.length > Math.ceil(MAX_IMAGE_BYTES / 3) * 4 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(base64) || base64.length % 4 === 1) {
    throw new Error('请选择有效图片，压缩后大小须在 1 MB 以内')
  }
  const bytes = Buffer.from(base64, 'base64')
  if (bytes.length > MAX_IMAGE_BYTES) throw new Error('压缩后图片须在 1 MB 以内')
  if (bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) return { base64, bytes, mime: 'image/jpeg', ext: 'jpg' }
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return { base64, bytes, mime: 'image/png', ext: 'png' }
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return { base64, bytes, mime: 'image/webp', ext: 'webp' }
  throw new Error('请上传 JPEG、PNG 或 WebP 图片')
}

module.exports = { decodeImage, MAX_JOB_AGE_MS }
