const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

// 只允许商家端小程序调用被共享的云环境
const ALLOWED_APPIDS = ['wx104ced6e665bd1f6']

exports.main = async () => {
  const ctx = cloud.getWXContext()
  if (ALLOWED_APPIDS.indexOf(ctx.FROM_APPID) < 0) {
    return { errCode: 403, errMsg: '未授权的调用方：' + (ctx.FROM_APPID || 'unknown') }
  }
  return {
    errCode: 0,
    errMsg: '',
    auth: JSON.stringify({ role: 'merchant-mini-program' }),
  }
}
