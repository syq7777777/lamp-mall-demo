const config = require('../config')

const TOKEN_KEY = 'lumina.mp.merchant.token.v1'
const USER_KEY = 'lumina.mp.merchant.user.v1'

let instance = null
let ready = null
let redirecting = false

function handleExpired(message) {
  if (redirecting) return
  redirecting = true
  clearSession()
  wx.showModal({
    title: '登录已过期',
    content: message || '登录已过期，请重新登录',
    showCancel: false,
    confirmText: '重新登录',
    success: () => {
      wx.reLaunch({ url: '/pages/login/login' })
    },
    complete: () => {
      redirecting = false
    },
  })
}

function getToken() {
  try {
    return wx.getStorageSync(TOKEN_KEY) || ''
  } catch (e) {
    return ''
  }
}

function currentMerchant() {
  try {
    return wx.getStorageSync(USER_KEY) || null
  } catch (e) {
    return null
  }
}

function setSession(data) {
  wx.setStorageSync(TOKEN_KEY, data.token)
  wx.setStorageSync(USER_KEY, data)
}

function clearSession() {
  try {
    wx.removeStorageSync(TOKEN_KEY)
    wx.removeStorageSync(USER_KEY)
  } catch (e) {
    /* ignore */
  }
}

function updateMerchantCache(patch) {
  const current = currentMerchant()
  if (!current) return null
  const next = Object.assign({}, current, patch || {})
  try {
    wx.setStorageSync(USER_KEY, next)
  } catch (e) {
    /* ignore */
  }
  return next
}

function init() {
  if (ready) return ready
  if (!config.RESOURCE_ENV) {
    return Promise.reject(new Error('请先在 config.js 填写顾客端云环境 ID'))
  }
  if (!wx.cloud || !wx.cloud.Cloud) {
    return Promise.reject(new Error('当前基础库不支持环境共享，请升级开发者工具/基础库'))
  }
  instance = new wx.cloud.Cloud({
    resourceAppid: config.RESOURCE_APPID,
    resourceEnv: config.RESOURCE_ENV,
  })
  ready = instance
    .init()
    .then(() => instance)
    .catch((err) => {
      ready = null
      const e = new Error((err && err.errMsg) || '云环境初始化失败，请检查环境共享授权')
      e.code = 'CLOUD_INIT'
      throw e
    })
  return ready
}

function call(action, payload) {
  return init().then(
    (cloudInstance) =>
      new Promise((resolve, reject) => {
        cloudInstance.callFunction({
          name: 'mall',
          data: { action: action, payload: payload || {}, token: getToken() },
          success(res) {
            const result = res.result
            if (!result || !result.ok) {
              const err = new Error((result && result.message) || '云端服务暂不可用')
              err.code = (result && result.code) || 'CLOUD_ERROR'
              if (err.message.indexOf('登录已过期') >= 0) handleExpired(err.message)
              reject(err)
              return
            }
            resolve(result.data)
          },
          fail(err) {
            const e = new Error((err && err.errMsg) || '云函数调用失败')
            e.code = 'CLOUD_FAIL'
            reject(e)
          },
        })
      }),
  )
}

module.exports = {
  init,
  call,
  getToken,
  currentMerchant,
  setSession,
  updateMerchantCache,
  clearSession,
}
