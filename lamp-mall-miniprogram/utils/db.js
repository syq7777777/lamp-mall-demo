const seed = require('../data/seed')

const DB_KEY = 'lumina.mp.db.v1'
const SESSION_KEY = 'lumina.mp.session.customer.v1'

const clone = (value) => JSON.parse(JSON.stringify(value))

function ensureDB() {
  try {
    const raw = wx.getStorageSync(DB_KEY)
    if (!raw || !raw.spus) writeDB(clone(seed))
  } catch (e) {
    writeDB(clone(seed))
  }
}

function readDB() {
  ensureDB()
  try {
    return wx.getStorageSync(DB_KEY)
  } catch (e) {
    return clone(seed)
  }
}

function writeDB(db) {
  try {
    wx.setStorageSync(DB_KEY, db)
  } catch (e) {
    wx.showToast({ title: '本地存储空间不足', icon: 'none' })
    throw e
  }
}

function resetDB() {
  writeDB(clone(seed))
  clearSession()
}

function getSession() {
  try {
    return wx.getStorageSync(SESSION_KEY) || ''
  } catch (e) {
    return ''
  }
}

function setSession(userId) {
  wx.setStorageSync(SESSION_KEY, userId)
}

function clearSession() {
  try {
    wx.removeStorageSync(SESSION_KEY)
  } catch (e) {
    /* ignore */
  }
}

function uid(prefix) {
  return prefix + '-' + Math.random().toString(36).slice(2, 8)
}

module.exports = {
  seed,
  DB_KEY,
  SESSION_KEY,
  clone,
  ensureDB,
  readDB,
  writeDB,
  resetDB,
  getSession,
  setSession,
  clearSession,
  uid,
}
