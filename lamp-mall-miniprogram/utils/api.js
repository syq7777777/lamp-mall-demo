const config = require('../config')

// 有云环境就走云函数，否则维持本地演示，页面代码完全不变
module.exports = config.CLOUD_ENV ? require('./api-cloud') : require('./api-local')
