/**
 * 云开发模式的数据访问层。
 * 页面只调用这里，不直接碰云数据库；换手机后同一微信账号通过云函数 openid 拿到同一份数据。
 * 支付仍是模拟：云函数只改订单状态，不调用微信支付。
 */
const features = require('../data/image-features')

const USER_KEY = 'lumina.mp.cloud.user.v1'

const ERROR_EN = {
  '商品不存在或已下架': 'This product is unavailable or off shelf',
  '商品不存在': 'Product not found',
  '该规格暂无有效报价': 'No valid quote for this SKU',
  '该报价已失效': 'This quote has expired',
  '库存不足': 'Insufficient stock',
  '订单不存在': 'Order not found',
  '无权操作该订单': 'You are not allowed to operate this order',
  '只有已支付待确认的订单可以确认': 'Only paid orders awaiting confirmation can be confirmed',
  '只有待确认订单可以拒绝': 'Only orders awaiting confirmation can be rejected',
  '只有待发货订单可以发货': 'Only orders awaiting shipment can be shipped',
  '当前订单状态不支持确认收货': 'This order cannot be confirmed as received',
  '订单完成后才能评价': 'You can review only after the order is completed',
  '该商品已评价过了': 'This item has already been reviewed',
  '请选择 1–5 星评分': 'Choose a rating between 1 and 5',
  '评价内容至少 5 个字': 'Review must be at least 5 characters',
  '请填写物流公司与运单号': 'Enter carrier and tracking number',
  '请填写拒绝原因': 'Enter a rejection reason',
  '账号已被平台禁用，请联系客服': 'This account is disabled. Please contact customer service.',
  '手机号或密码错误': 'Incorrect phone or password',
  '该手机号已注册': 'This phone number is already registered',
  '该手机号尚未注册': 'This phone number is not registered',
  '验证码错误': 'Incorrect verification code',
}

const localizeCloudError = (message) => {
  const lang = wx.getStorageSync('lumina.lang') || 'zh'
  if (lang !== 'en') return message
  return ERROR_EN[message] || message
}

function call(action, payload) {
  return new Promise((resolve, reject) => {
    wx.cloud.callFunction({
      name: 'mall',
      data: {
        action: action,
        payload: payload || {},
        customerPhone:
          (currentUser() && currentUser().mode === 'phone' && currentUser().phone) || '',
      },
      success(res) {
        const result = res.result
        if (!result || !result.ok) {
          const err = new Error(localizeCloudError((result && result.message) || 'Cloud service unavailable'))
          err.code = (result && result.code) || 'CLOUD_ERROR'
          reject(err)
          return
        }
        resolve(result.data)
      },
      fail(err) {
        const e = new Error((err && err.errMsg) || 'Cloud function call failed')
        e.code = 'CLOUD_FAIL'
        reject(e)
      },
    })
  })
}

function currentUser() {
  try {
    return wx.getStorageSync(USER_KEY) || null
  } catch (e) {
    return null
  }
}

async function login() {
  const user = await call('login')
  wx.setStorageSync(USER_KEY, user)
  return user
}

async function loginByPhone(phone, password) {
  const user = await call('loginByPhone', { phone, password })
  wx.setStorageSync(USER_KEY, user)
  return user
}

async function register(phone, password, code) {
  const user = await call('register', { phone, password, code })
  wx.setStorageSync(USER_KEY, user)
  return user
}

async function resetPassword(phone, password, code) {
  return call('resetPassword', { phone, password, code })
}

async function updateProfile(username) {
  const user = await call('updateProfile', { username })
  wx.setStorageSync(USER_KEY, user)
  return user
}

async function logout() {
  try {
    wx.removeStorageSync(USER_KEY)
  } catch (e) {
    /* ignore */
  }
}

async function initCloud() {
  return call('init')
}

async function getSettings() {
  return call('getSettings')
}

async function getCategories() {
  return call('categories')
}

async function search(query) {
  return call('search', query)
}

async function getProduct(id) {
  return call('product', { id })
}

async function getCheckoutInfo(offerId) {
  return call('checkout', { offerId })
}

async function createOrder(input) {
  return call('createOrder', input)
}

async function listOrders() {
  return call('listOrders')
}

async function getOrder(id) {
  return call('getOrder', { id })
}

async function payOrder(orderId, method) {
  return call('payOrder', { orderId, method })
}

async function cancelOrder(id) {
  return call('cancelOrder', { id })
}

async function confirmReceipt(id) {
  return call('confirmReceipt', { id })
}

async function submitReview(input) {
  return call('submitReview', input)
}

async function listAddresses() {
  return call('addresses')
}

async function saveAddress(input) {
  return call('saveAddress', input)
}

async function removeAddress(id) {
  return call('removeAddress', { id })
}

async function getImageCandidates() {
  const list = await call('imageCandidates')
  const map = {}
  features.forEach((entry) => {
    map[entry.name] = entry.feature
  })
  return list
    .map((item) => Object.assign({}, item, { feature: map[item.name] }))
    .filter((item) => item.feature)
}

async function resetDemoData() {
  await call('resetMine')
  try {
    wx.removeStorageSync(USER_KEY)
  } catch (e) {
    /* ignore */
  }
}

module.exports = {
  login,
  loginByPhone,
  register,
  resetPassword,
  updateProfile,
  logout,
  currentUser,
  initCloud,
  getSettings,
  getCategories,
  search,
  getProduct,
  getCheckoutInfo,
  createOrder,
  listOrders,
  getOrder,
  payOrder,
  cancelOrder,
  confirmReceipt,
  submitReview,
  listAddresses,
  saveAddress,
  removeAddress,
  getImageCandidates,
  resetDemoData,
}
