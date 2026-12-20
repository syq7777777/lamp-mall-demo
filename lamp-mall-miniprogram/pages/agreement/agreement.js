Page({
  data: {
    title: '用户协议',
    sections: [],
  },

  onLoad(options) {
    const type = options.type || 'user'
    const lang = wx.getStorageSync('lumina.lang') || 'zh'
    const isPrivacy = type === 'privacy'
    wx.setNavigationBarTitle({
      title: lang === 'en' ? (isPrivacy ? 'Privacy Policy' : 'User Agreement') : (isPrivacy ? '隐私政策' : '用户协议'),
    })
    if (isPrivacy) {
      this.setData(this.privacy(lang))
      return
    }
    this.setData(this.userAgreement(lang))
  },

  userAgreement(lang) {
    const zh = [
      { h: '一、服务内容', p: '灯具商城提供商品展示、搜索与以图搜图、价格比较、客服咨询、订单跟踪和商品评价等服务。具体功能可能因版本、设备或网络情况有所调整。' },
      { h: '二、账号注册与使用', p: '请使用本人手机号注册，并妥善保管密码和验证码。账号仅限本人使用，不得冒用他人身份、批量注册或以其他方式影响平台正常运营。发现账号异常请及时联系客服。' },
      { h: '三、商品、报价与订单', p: '商品图片、参数、价格和库存以平台页面及商家确认信息为准。本商城采用客服咨询和平台代客下单方式，暂不提供在线支付；订单提交后可能因库存、商家确认或超时规则被取消，库存会相应释放。' },
      { h: '四、商家服务', p: '入驻商家应提交真实、有效的资质信息，对所发布商品、SKU、报价和库存负责，并按平台规则处理订单、发货和售后。平台有权对商家资质、商品和报价进行审核。' },
      { h: '五、评价与内容', p: '仅完成订单的用户可以评价。评价应真实、合法，不得包含违法、侵权、虚假或骚扰性内容。平台有权对违规内容进行隐藏、删除或限制展示，商家可在规则范围内回复评价。' },
      { h: '六、用户行为规范', p: '不得利用本小程序从事违法活动、恶意下单、虚假交易、刷评、抓取数据、攻击系统或干扰其他用户。因违规造成损失的，平台有权限制账号功能并保留追责权利。' },
      { h: '七、知识产权', p: '平台页面设计、文字、图片、标识及程序内容受法律保护。未经授权，不得复制、传播、改编或用于商业用途；用户上传的评价图片和内容应确保拥有合法权利。' },
      { h: '八、隐私与数据保护', p: '平台按照《隐私政策》处理个人信息。使用本服务即表示你已阅读并同意本协议和隐私政策。' },
      { h: '九、服务变更与终止', p: '平台可根据运营需要更新、暂停或终止部分功能，并会尽可能提前告知。用户可停止使用或联系客服申请删除账号数据。' },
      { h: '十、争议与联系', p: '因使用本服务发生争议，双方应友好协商解决；协商不成的，可依法向有管辖权的人民法院提起诉讼。如有疑问，请通过小程序内客服入口联系我们。' },
    ]
    const en = [
      { h: '1. Services', p: 'Lighting Mall provides product browsing, search and image search, price comparison, customer-service consultation, order tracking and product reviews. Features may change by version, device or network.' },
      { h: '2. Accounts', p: 'Register with your own phone number and keep your password and verification codes secure. Do not impersonate others, bulk-register or disrupt the platform. Contact customer service if you notice unusual account activity.' },
      { h: '3. Products, Quotes and Orders', p: 'Product images, specifications, prices and stock are subject to the page and merchant confirmation. Orders are created after customer-service consultation and do not use online payment. Orders may be cancelled for stock, confirmation or timeout reasons, and stock will be released accordingly.' },
      { h: '4. Merchants', p: 'Merchants must provide valid qualifications and are responsible for their products, SKUs, quotes and stock, order handling, shipping and after-sales service. The platform may review merchant qualifications, products and quotes.' },
      { h: '5. Reviews and Content', p: 'Only customers with completed orders may review. Reviews must be genuine and lawful. The platform may hide or remove violating content, and merchants may reply within the rules.' },
      { h: '6. User Conduct', p: 'Do not use the mini program for unlawful activities, malicious ordering, fake transactions, review manipulation, scraping, attacks or interference with other users. The platform may restrict accounts and pursue remedies.' },
      { h: '7. Intellectual Property', p: 'Page designs, text, images, marks and program content are protected by law. Do not copy, redistribute or use them commercially without permission. You must have rights to content you upload.' },
      { h: '8. Privacy', p: 'Personal information is handled under the Privacy Policy. By using the service you confirm that you have read and agree to this agreement and the Privacy Policy.' },
      { h: '9. Changes and Termination', p: 'The platform may update, suspend or terminate some features and will give notice where reasonably possible. You may stop using the service or contact customer service to request account data deletion.' },
      { h: '10. Disputes and Contact', p: 'Disputes should first be resolved through friendly consultation. If consultation fails, either party may bring a claim before a court with jurisdiction under law. Contact us through the customer-service entry in the mini program.' },
    ]
    return { title: lang === 'en' ? 'User Agreement' : '用户协议', sections: lang === 'en' ? en : zh }
  },

  privacy(lang) {
    const zh = [
      { h: '一、我们收集的信息', p: '为注册和登录，我们收集手机号、验证码及登录凭证；为完善资料和展示，你可能提供昵称、头像；为完成订单，我们收集收货人姓名、手机号、收货地址、订单商品和状态；为提供评价和客服，我们处理评价文字、图片、视频及你主动提供的信息；使用以图搜图时，你选择的图片会上传到图搜任务，任务完成后会清理原图数据。为保障安全和排查故障，我们可能记录必要的设备、网络和操作日志。' },
      { h: '二、我们如何使用信息', p: '上述信息用于注册登录、身份识别、订单创建与履约、库存和售后处理、评价展示、客服沟通、以图搜图、风险控制、故障排查及履行法律义务。未经你的同意，我们不会将信息用于与上述目的无关的用途。' },
      { h: '三、共享、委托处理与披露', p: '平台管理员和相关商家会在订单履约、客服和售后所需范围内访问必要信息；我们使用微信云开发等基础服务存储和处理数据。除履约必需、法律法规要求或取得你的单独同意外，我们不会向其他第三方出售或提供你的个人信息。' },
      { h: '四、存储与安全', p: '信息存储在微信云开发环境及相关服务中。我们采取访问控制、权限管理和必要的安全措施保护数据，防止未经授权的访问、泄露、篡改或丢失。数据保存期限为实现服务目的所需的最短期限，法律法规另有规定的除外。' },
      { h: '五、你的权利', p: '你可以在「我的」中查看和修改昵称、头像和收货地址；可以联系客服更正或删除相关信息、撤回授权或申请删除账号数据。部分信息删除后可能影响订单履约、售后或评价展示。' },
      { h: '六、未成年人保护', p: '未满十四周岁的未成年人应在监护人同意和指导下使用本服务。我们不会主动收集未成年人的个人信息；如发现误收集，会依法处理。' },
      { h: '七、政策更新与联系我们', p: '本政策可能根据功能或法规变化更新，我们会在小程序内发布更新内容。如对个人信息处理有疑问、意见或投诉，请通过小程序内的客服入口联系我们。' },
    ]
    const en = [
      { h: '1. Information We Collect', p: 'For registration and login we collect your phone number, verification code and login credentials. You may provide a nickname and avatar. For order fulfilment we collect the recipient name, phone number, delivery address, ordered items and order status. Reviews and customer-service requests may include text, images, videos and information you provide. Image-search uploads are stored for the search job and the original image data is cleared after the job finishes. Necessary device, network and operation logs may be recorded for security and troubleshooting.' },
      { h: '2. How We Use Information', p: 'We use this information for registration, identity, order creation and fulfilment, stock and after-sales handling, reviews, customer service, image search, risk control, troubleshooting and legal obligations. We do not use it for unrelated purposes without your consent.' },
      { h: '3. Sharing and Processing', p: 'Platform administrators and relevant merchants access necessary information for fulfilment, customer service and after-sales support. We use WeChat Cloud Development and related infrastructure to store and process data. We do not sell or provide your personal information to other third parties except as required for fulfilment, by law or with your separate consent.' },
      { h: '4. Storage and Security', p: 'Information is stored in the WeChat Cloud Development environment and related services. We use access controls, permission management and reasonable security measures to protect it. We retain data only for the shortest period needed for the service, unless law requires otherwise.' },
      { h: '5. Your Rights', p: 'You can view and edit your nickname, avatar and addresses under Me. You can contact customer service to correct or delete information, withdraw consent or request account data deletion. Deleting some information may affect fulfilment, after-sales service or reviews.' },
      { h: '6. Minors', p: 'Users under 14 should use the service with guardian consent and guidance. We do not intentionally collect minors\u2019 personal information and will handle any accidental collection in accordance with law.' },
      { h: '7. Updates and Contact', p: 'This policy may be updated as features or laws change, and updates will be published in the mini program. For questions, comments or complaints about personal information, contact us through the customer-service entry in the mini program.' },
    ]
    return { title: lang === 'en' ? 'Privacy Policy' : '隐私政策', sections: lang === 'en' ? en : zh }
  },
})
