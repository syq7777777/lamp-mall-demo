import 'dotenv/config'
import tcb from '@cloudbase/node-sdk'
import fs from 'node:fs'
const app = tcb.init({ env: process.env.CLOUDBASE_ENV || 'cloud1-d2gcyqijw756569b5', accessKey: process.env.CLOUDBASE_APIKEY })
const file = 'C:/Users/syq15/Desktop/LampMall-complete-project-20261209/LampMall/real_queries/images/SPU020_room_1.jpg'
const imageBase64 = fs.readFileSync(file).toString('base64')
const started = Date.now()
try {
  const res = await app.callFunction({ name: 'mall', data: { action: 'imageSearch', payload: { imageBase64, topK: 5 } } })
  const result = res.result || {}
  console.log(JSON.stringify({ ms: Date.now() - started, ok: result.ok, message: result.message, hit: result.data && result.data.hit, count: result.data && result.data.results && result.data.results.length, first: result.data && result.data.results && result.data.results[0] && result.data.results[0].title }, null, 2))
} catch (e) {
  console.log(JSON.stringify({ ms: Date.now() - started, error: e.message, code: e.code }, null, 2))
}
