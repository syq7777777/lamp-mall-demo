import { randomUUID } from 'node:crypto'
import workflow from '../lamp-mall-miniprogram/cloudfunctions/mall/order-workflow.js'
import imageJobs from '../lamp-mall-miniprogram/cloudfunctions/mall/image-jobs.js'

const { readDocument, setDocument } = workflow
const { decodeImage, MAX_JOB_AGE_MS } = imageJobs
const LEASE_MS = 20000

export function createImageSearch(base, idMap, fetchImage = fetch) {
  return async (base64) => {
    if (!base) throw new Error('图搜服务未配置')
    const image = decodeImage(base64)
    const form = new FormData()
    form.append('file', new Blob([image.bytes], { type: image.mime }), `query.${image.ext}`)
    const response = await fetchImage(`${base}/api/customer/search/image?top_k=8`, {
      method: 'POST', body: form, signal: AbortSignal.timeout(12000),
    })
    if (!response.ok) throw new Error(`图搜服务请求失败（HTTP ${response.status}）`)
    const payload = await response.json()
    if (payload.code !== 200 || !Array.isArray(payload.data?.results)) throw new Error('图搜服务返回异常')
    const data = payload.data
    const results = data.hit === false ? [] : data.results.slice(0, 8).map((item) => {
      const mapped = idMap[item.assetId]
      return mapped ? { ...item, spuId: mapped.spuId, mallImage: mapped.image } : item
    })
    return { ...data, results, hit: results.length > 0 }
  }
}

export function createImageWorker(db, search) {
  let polling = false

  async function processJob(id) {
    const token = randomUUID()
    const claimed = await db.runTransaction(async (tx) => {
      const job = await readDocument(tx, 'image_jobs', id)
      const now = Date.now()
      if (!job || (job.status !== 'pending' && !(job.status === 'processing' && job.leaseUntil <= now))) return null
      if (now - job.createdAt >= MAX_JOB_AGE_MS) {
        await setDocument(tx, 'image_jobs', id, {
          ...job, status: 'error', message: '图搜任务已过期，请重新提交', imageBase64: '', finishedAt: now,
        })
        return null
      }
      await setDocument(tx, 'image_jobs', id, { ...job, status: 'processing', leaseToken: token, leaseUntil: now + LEASE_MS })
      return job
    })
    if (!claimed) return
    let result
    try {
      const data = await search(claimed.imageBase64)
      result = { status: 'done', results: data.results, hit: data.hit, threshold: data.threshold ?? 0, modelVersion: data.modelVersion || '' }
    } catch (error) {
      const message = error.name === 'TimeoutError' ? '图搜服务响应超时' : error.message || '图搜服务不可用'
      result = { status: 'error', message }
    }
    await db.runTransaction(async (tx) => {
      const current = await readDocument(tx, 'image_jobs', id)
      if (current?.status !== 'processing' || current.leaseToken !== token) return
      await setDocument(tx, 'image_jobs', id, { ...current, ...result, leaseToken: '', leaseUntil: 0, imageBase64: '', finishedAt: Date.now() })
    })
  }

  return async function poll() {
    if (polling) return
    polling = true
    try {
      const queue = db.collection('image_jobs')
      const [stale, pending] = await Promise.all([
        queue.where({ status: 'processing', leaseUntil: db.command.lte(Date.now()) }).limit(3).get(),
        queue.where({ status: 'pending' }).orderBy('createdAt', 'asc').limit(3).get(),
      ])
      if (stale.code || pending.code) throw new Error(stale.message || pending.message || '图搜队列读取失败')
      const jobs = [...stale.data, ...pending.data].filter((job) => job._id || job.id)
      await Promise.allSettled(jobs.map((job) => processJob(job._id || job.id))).then((results) => {
        for (const result of results) if (result.status === 'rejected') console.error('[image-jobs]', result.reason.message)
      })
    } finally {
      polling = false
    }
  }
}
