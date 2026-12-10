const cloud = require('./cloud')

async function login(phone, password) {
  const data = await cloud.call('merchantLogin', { phone, password })
  cloud.setSession(data)
  return data
}

async function registerMerchant(payload) {
  const data = await cloud.call('merchantRegister', payload)
  cloud.setSession(data)
  return data
}

async function sendSmsCode(payload) {
  return cloud.call('sendSmsCode', payload)
}

async function logout() {
  try {
    await cloud.call('merchantLogout')
  } catch (e) {
    /* 会话失效也要清本地 */
  }
  cloud.clearSession()
}

function currentMerchant() {
  return cloud.currentMerchant()
}

async function dashboard() {
  return cloud.call('merchantDashboard')
}

async function qualification() {
  return cloud.call('merchantQualification')
}

async function search(query) {
  return cloud.call('search', query || {})
}

async function getSettings() {
  return cloud.call('getSettings')
}

async function categories() {
  return cloud.call('categories')
}

async function products() {
  return cloud.call('merchantProducts')
}

async function productDetail(id) {
  return cloud.call('merchantProductDetail', { id })
}

async function saveProduct(payload) {
  return cloud.call('merchantSaveProduct', payload)
}

async function offerDetail(id) {
  return cloud.call('merchantOfferDetail', { id })
}

async function saveOffer(payload) {
  return cloud.call('merchantSaveOffer', payload)
}

async function saveQualification(payload) {
  return cloud.call('merchantSaveQualification', payload)
}

async function resetPassword(phone, password, code) {
  return cloud.call('merchantResetPassword', { phone, password, code })
}

async function deleteOffer(id) {
  return cloud.call('merchantDeleteOffer', { id })
}

async function offers() {
  return cloud.call('merchantOffers')
}

async function reviews() {
  return cloud.call('merchantReviews')
}

async function orders() {
  return cloud.call('merchantOrders')
}

async function orderDetail(id) {
  return cloud.call('merchantOrderDetail', { id })
}

async function confirmOrder(id) {
  return cloud.call('merchantConfirmOrder', { id })
}

async function rejectOrder(id, reason) {
  return cloud.call('merchantRejectOrder', { id, reason })
}

async function shipOrder(id, carrier, trackingNo, voucher) {
  return cloud.call('merchantShipOrder', { id, carrier, trackingNo, voucher })
}

module.exports = {
  login,
  registerMerchant,
  sendSmsCode,
  logout,
  currentMerchant,
  dashboard,
  qualification,
  search,
  categories,
  getSettings,
  products,
  productDetail,
  saveProduct,
  offerDetail,
  saveOffer,
  saveQualification,
  resetPassword,
  offers,
  deleteOffer,
  reviews,
  orders,
  orderDetail,
  confirmOrder,
  rejectOrder,
  shipOrder,
}
