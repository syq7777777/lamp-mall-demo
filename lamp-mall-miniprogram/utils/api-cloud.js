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
  'SKU 不存在': 'SKU not found',
  '报价不存在或已失效': 'Quote not found or expired',
  '报价已失效，请重新选择': 'This quote has expired. Please choose again.',
  '当前订单状态不支持支付': 'Payment is not allowed in the current order status',
  '登录已过期，请重新登录': 'Session expired. Please sign in again.',
  '订单商品不存在': 'Order item not found',
  '该手机号已注册商家': 'This phone number is already registered as a merchant',
  '请填写收货人': 'Enter the recipient',
  '请填写所在地区': 'Enter the region',
  '请填写详细地址': 'Enter the full address',
  '请填写有效价格': 'Enter a valid price',
  '请填写有效库存': 'Enter valid stock',
  '请选择收货地址': 'Choose a delivery address',
  '商品不存在或不属于当前商家': 'Product not found for this merchant',
  '商品或报价不存在': 'Product or quote not found',
  '商品信息不完整': 'Product information is incomplete',
  '商品已下架，暂时无法下单': 'This product is off shelf and cannot be ordered',
  '手机号或密码不正确': 'Incorrect phone or password',
  '数量至少为 1': 'Quantity must be at least 1',
  '无权编辑该报价': 'You cannot edit this quote',
  '无权编辑该商品': 'You cannot edit this product',
  '无权操作该商品': 'You cannot operate this product',
  '无权查看该报价': 'You cannot view this quote',
  '无权查看该订单': 'You cannot view this order',
  '无权删除该报价': 'You cannot delete this quote',
  '验证码不正确（演示验证码 123456）': 'Incorrect code (demo code: 123456)',
  '用户名需要 2-16 个字符': 'Username must be 2-16 characters',
  '用户名已被占用': 'This username is already taken',
  '支付超时，订单已取消': 'Payment timed out and the order was cancelled',
  '只能评价自己的订单': 'You can review only your own order',
  '只能删除本人的地址': 'You can delete only your own address',
  '只能修改本人的地址': 'You can edit only your own address',
  '只能支付自己的订单': 'You can pay only for your own order',
  '至少保留一个 SKU': 'Keep at least one SKU',
  '手机号格式不正确': 'Invalid phone number',
  '密码至少 8 位': 'Password must be at least 8 characters',
  '商家资质异常，暂时无法下单': 'This merchant cannot accept orders right now',
  '商家已确认订单，如需取消请联系商家': 'The merchant has confirmed this order. Contact the merchant to cancel.',
  '商家已被平台拉黑，不能登录': 'This merchant has been blocked by the platform',
}

const localizeCloudError = (message) => {
  const lang = wx.getStorageSync('lumina.lang') || 'zh'
  if (lang !== 'en') return message
  if (ERROR_EN[message]) return ERROR_EN[message]
  return /[\u4e00-\u9fff]/.test(message) ? 'Cloud request failed' : message
}

function call(action, payload) {
  return new Promise((resolve, reject) => {
    wx.cloud.callFunction({
      name: 'mall',
      data: {
        action: action,
        payload: payload || {},
        customerPhone: (currentUser() && currentUser().phone) || '',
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

async function sendSmsCode(phone) {
  return call('sendSmsCode', { phone })
}

async function register(phone, password, code) {
  const user = await call('register', { phone, password, code })
  wx.setStorageSync(USER_KEY, user)
  return user
}

async function resetPassword(phone, password, code) {
  return call('resetPassword', { phone, password, code })
}

async function updateProfile(username, avatar) {
  const user = await call('updateProfile', { username, avatar })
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

async function productCode(id) {
  let envVersion = 'trial'
  try {
    const info = wx.getAccountInfoSync()
    envVersion = info.miniProgram.envVersion || 'trial'
  } catch (e) {}
  const res = await call('productCode', { id, envVersion })
  return res && res.data ? res.data : res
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

async function updateOrderAddress(orderId, addressId) {
  return call('updateOrderAddress', { id: orderId, addressId })
}

async function confirmReceipt(id) {
  return call('confirmReceipt', { id })
}

async function submitReview(input) {
  return call('submitReview', input)
}

async function followUpReview(reviewId, input) {
  return call('followUpReview', Object.assign({ reviewId }, input || {}))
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

async function imageSearch(input) {
  return call('imageSearch', input || {})
}

async function submitImageSearch(imageBase64) {
  return call('submitImageSearch', { imageBase64 })
}

async function getImageSearchResult(id) {
  return call('imageSearchResult', { id })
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
  sendSmsCode,
  resetPassword,
  updateProfile,
  logout,
  currentUser,
  initCloud,
  getSettings,
  getCategories,
  search,
  getProduct,
  productCode,
  getCheckoutInfo,
  createOrder,
  listOrders,
  getOrder,
  payOrder,
  cancelOrder,
  updateOrderAddress,
  confirmReceipt,
  submitReview,
  followUpReview,
  listAddresses,
  saveAddress,
  removeAddress,
  getImageCandidates,
  imageSearch,
  submitImageSearch,
  getImageSearchResult,
  resetDemoData,
}
