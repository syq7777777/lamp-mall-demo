# LUMINA 家居/灯具商城 · A 方案

按《灯具商城》需求思维导图实现的三角色商城：

| 端 | 目录 | 形态 |
| --- | --- | --- |
| 平台管理端 | `lamp-mall/` | PC Web（React + Vite） |
| 顾客端 | `lamp-mall-miniprogram/` | 微信小程序（原生 WXML/WXSS/JS） |
| 商家端 | `lamp-mall-merchant-miniprogram/` | 微信小程序（原生 WXML/WXSS/JS） |
| 同步/采集服务 | `lamp-mall-server/` | Node.js + Express + CloudBase |

## 业务说明

- 顾客端只做浏览、搜索、图搜、分类、商品详情、客服咨询、订单跟踪和图文/视频评价，不提供在线支付。
- 管理端创建代客订单，维护客户、商家、商品/SKU、利润率、商家黑名单、轮播图、客服二维码、采购和评论回复。
- 商家端负责资质认证、商品推荐、SKU 报价、我的报价、上下架、驳回重报和未读提醒。
- 商家端与顾客端是两个独立小程序，通过云开发环境共享数据。

## 本地运行

先确认要运行的场景。只复现本地测试可直接运行 `npm --prefix lamp-mall-server test`，不需要云开发凭证。三端联调时，先配置明确授权的测试环境，再启动后端和管理端。

### 管理端

```bash
cd lamp-mall
npm ci
npm run dev
```

地址：`http://localhost:5173/admin/`。顾客/商家 Web 入口已停用，只保留管理端。

### 后端

```bash
cd lamp-mall-server
npm ci
cp .env.example .env
# 填写测试 CLOUDBASE_ENV、CLOUDBASE_APIKEY 和 SEARCH_API_BASE
npm start
```

服务默认监听 `127.0.0.1:8000`，管理端通过 Vite 代理访问。`/api/health` 检查云数据库连接，`/api/customer/search/health` 显示是否配置检索服务。`.env` 不要提交。

Windows PowerShell 中可用 `Copy-Item .env.example .env` 创建配置文件。`SEARCH_API_BASE` 填运行后端的电脑能访问的检索服务地址。两项服务在同一台电脑时可用本机地址和实际端口。使用组员电脑上的服务时，填当时可达的局域网 IP 和端口。

### 小程序

1. 用微信开发者工具导入 `lamp-mall-miniprogram/` 和 `lamp-mall-merchant-miniprogram/`。
2. 在各自 `config.js` 填写云环境 ID；商家端通过云开发环境共享访问顾客端环境。
3. 云函数 `cloudfunctions/mall` 部署在顾客端云环境。
4. 顾客端 AppID：`wx2c749139b961f846`；商家端 AppID：`wx104ced6e665bd1f6`。

### 云函数部署

云函数源码在 `lamp-mall-miniprogram/cloudfunctions/`。在仓库根目录可以用 Python 3 从源码重建并核对本地部署包：

```bash
python lamp-mall-miniprogram/deploy/package-functions.py
python lamp-mall-miniprogram/deploy/package-functions.py --check
```

`deploy/mall.zip` 和 `deploy/cloudbase_auth.zip` 包含各函数源码和依赖清单。部署 `mall` 时在微信开发者工具选择「上传并部署：云端安装依赖」，或从源码目录安装锁定依赖后使用以下 CLI：

```bash
cd lamp-mall-miniprogram/cloudfunctions/mall
npm ci --omit=dev
cd ../../..
wechatide -c <clientName> cloud_fn_deploy \
  --appid wx2c749139b961f846 \
  --env <测试环境ID> \
  --path ./lamp-mall-miniprogram/cloudfunctions/mall
```

部署时开发者工具会弹确认，确认后新代码才生效。修改 `cloudfunctions/mall/` 下的入口或模块后，都需要重新打包和部署 `mall`。云数据库须有 `image_jobs` 和 `auditLogs` 集合。新环境由云函数初始化，旧环境可在 CloudBase 控制台核对集合是否齐全。

### 真机预览

在微信开发者工具中打开对应小程序，生成预览二维码后用微信扫码。顾客端和商家端是两个独立 AppID，不要扫错项目。


## 商家客服微信

商家新增商品时必须填写客服微信号，保存在商品 `serviceWechatId` 字段；顾客在商品详情点「联系客服咨询」时优先展示该商品商家的微信号。未填写客服微信的老商品回退平台统一客服配置。

## 商家注册与认证

商家注册只填手机号、验证码、密码；演示验证码为 `123456`。店铺名称、法人姓名、营业执照号、联系电话和地址在登录后进入「我的 → 商家认证」单独填写并提交审核。

## 订单规则

- 管理员登录后，建单页按商家、商品和 SKU 选择有效报价作为库存来源。最终成交单价由管理员填写。
- 云端将订单、报价扣减和审计日志放进同一事务。界面收到云端确认后才提示成功；响应丢失时提交同一份表单会复用原提交编号。
- 管理端代客建单后进入「待商家确认」，商家确认后才进入「待发货」。
- 待确认超过 24 小时未处理，订单自动取消，库存释放。
- 待发货超过 48 小时未发货，订单自动取消，库存释放。
- 已发货超过 7 天顾客未确认收货，订单自动完成。
- 已取消订单会从采购列表隐藏。新单取消或商家拒绝时释放一次库存，旧单沿用原履约规则。

> 订单归属：管理端代客建单按手机号绑定 `phone-手机号`。顾客用「手机号登录」才能看到对应订单；仅微信 openid 登录且未绑定手机号时，不会自动关联手机号订单。

## 以图搜图

- 在 `lamp-mall-server/.env` 配置 `SEARCH_API_BASE` 为可稳定访问的检索服务。服务需提供 `POST /api/customer/search/image?top_k=8`，接收 multipart `file` 字段并返回 `{code: 200, data: {results, hit, threshold, modelVersion}}`。
- 两个小程序将压缩图片交给 `mall` 云函数，Node 服务轮询 `image_jobs`、调用检索服务并写回结果。成功或失败后，任务记录清除原图数据。检索返回无匹配时显示无结果。
- 云图搜失败或超时时，顾客端尝试用现有的颜色和轮廓特征匹配商城候选商品，并标记「本机颜色与轮廓匹配」。商家端提示重试，按商品 ID 匹配本店商品。
- 本地测试可运行 `cd lamp-mall-server` 后的 `npm test`。测试使用模拟云库和检索服务。真机联调时用已知灯具图、无匹配图和停用检索服务分别验证结果、空状态和回退。

## 验收材料

订单演练实际使用管理端浏览器，顾客端和商家端通过页面脚本连接同一套模拟数据库。图搜演练运行了本机 ResNet18 实际推理，微信云 SDK 和数据库使用本地模拟。实际 CloudBase、外部检索服务与微信真机结果待验证。

## 演示账号

- 顾客：`13800000001 / 123456`
- 商家：`13900000001 / 123456`
- 管理员：`13700000001 / 123456`

## 注意

- 顾客端不含在线支付；订单由管理端创建。
- 仓库不包含 `.env`、`node_modules`、`dist` 和云服务密钥。
