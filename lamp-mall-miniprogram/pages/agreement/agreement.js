Page({
  data: {
    title: '用户协议',
    sections: [],
  },

  onLoad(options) {
    const type = options.type || 'user'
    const lang = wx.getStorageSync('lumina.lang') || 'zh'
    wx.setNavigationBarTitle({ title: lang === 'en' ? (type === 'privacy' ? 'Privacy Policy' : 'User Agreement') : (type === 'privacy' ? '隐私政策' : '用户协议') })
    if (type === 'privacy') {
      this.setData({
        title: lang === 'en' ? 'Privacy Policy' : '隐私政策',
        sections: lang === 'en' ? [
          { h: 'What we collect', p: 'To register, create orders and provide support, we store your phone number, delivery address, orders and reviews.' },
          { h: 'How we use it', p: 'This information is used only for order fulfilment, customer service and platform review. It is not sold to third parties.' },
          { h: 'Your rights', p: 'You can edit your username and addresses under Me, or contact customer service to request deletion.' },
          { h: 'Storage', p: 'Data is stored in WeChat Cloud and accessed only by authorized admins and the relevant merchant for fulfilment.' },
        ] : [
          { h: '我们收集什么', p: '为完成注册、下单与售后，我们会保存手机号、收货地址、订单与评价信息。' },
          { h: '如何使用', p: '这些信息仅用于商城交易履约、客服联系与平台审核，不会出售给第三方。' },
          { h: '你的权利', p: '你可以在「我的」修改用户名与地址，或联系客服申请删除账号数据。' },
          { h: '数据存储', p: '数据存储在微信云开发环境，仅授权管理员和对应商家在履约范围内访问。' },
        ],
      })
      return
    }
    this.setData({
      title: lang === 'en' ? 'User Agreement' : '用户协议',
      sections: lang === 'en' ? [
        { h: 'Service', p: 'LUMINA Lighting Mall provides product browsing, price comparison, customer service and order tracking.' },
        { h: 'Account', p: 'Register with your own phone number. Usernames must not impersonate others or contain illegal content.' },
        { h: 'Transactions', p: 'The mall uses customer-service consultation and platform-created orders. Final price and lead time are confirmed by the platform.' },
        { h: 'Reviews', p: 'Only completed orders can be reviewed. Reviews must be genuine; the platform may hide violating content.' },
      ] : [
        { h: '服务说明', p: 'LUMINA 灯具商城提供商品展示、比价、客服咨询与订单跟踪服务。' },
        { h: '账号', p: '请使用本人手机号注册，用户名不得冒用他人或包含违法内容。' },
        { h: '交易', p: '本商城按客服咨询与平台代客下单流程处理，具体价格与交期以客服确认为准。' },
        { h: '评价', p: '仅已完成订单可评价，评价内容需真实，平台有权隐藏违规内容。' },
      ],
    })
  },
})
