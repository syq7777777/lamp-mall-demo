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

### 管理端

```bash
cd lamp-mall
npm install
npm run dev
```

地址：`http://localhost:5173/admin/`。顾客/商家 Web 入口已停用，只保留管理端。

### 后端

```bash
cd lamp-mall-server
npm install
cp .env.example .env
# 填写 CloudBase 环境 ID 与服务 API Key
npm start
```

默认端口 `8000`，提供 `/api/health`、`/api/sync/pull`、`/api/sync/push`、`/api/collect`。`.env` 不要提交。

### 小程序

1. 用微信开发者工具导入 `lamp-mall-miniprogram/` 和 `lamp-mall-merchant-miniprogram/`。
2. 在各自 `config.js` 填写云环境 ID；商家端通过云开发环境共享访问顾客端环境。
3. 云函数 `cloudfunctions/mall` 部署在顾客端云环境。
4. 顾客端 AppID：`wx2c749139b961f846`；商家端 AppID：`wx104ced6e665bd1f6`。

### 云函数部署

云函数源码在 `lamp-mall-miniprogram/cloudfunctions/mall/`，需要用微信开发者工具或 CLI 部署到顾客端云环境：

```bash
cd lamp-mall-miniprogram/cloudfunctions/mall
npm install --omit=dev
cd ../../..
wechatide -c <clientName> cloud_fn_deploy \
  --appid wx2c749139b961f846 \
  --env cloud1-d2gcyqijw756569b5 \
  --path ./lamp-mall-miniprogram/cloudfunctions/mall
```

先本地安装 `wx-server-sdk` 再部署，避免云端出现 `Cannot find module 'wx-server-sdk'`。`node_modules` 不提交 GitHub。

部署时开发者工具会弹确认，确认后新代码才生效。只改小程序页面不需要部署云函数；改 `cloudfunctions/mall/index.js` 必须重新部署。

### 真机预览

在微信开发者工具中打开对应小程序，生成预览二维码后用微信扫码。顾客端和商家端是两个独立 AppID，不要扫错项目。


## 商家客服微信

商家新增商品时必须填写客服微信号，保存在商品 `serviceWechatId` 字段；顾客在商品详情点「联系客服咨询」时优先展示该商品商家的微信号。未填写客服微信的老商品回退平台统一客服配置。

## 商家注册与认证

商家注册只填手机号、验证码、密码；演示验证码为 `123456`。店铺名称、法人姓名、营业执照号、联系电话和地址在登录后进入「我的 → 商家认证」单独填写并提交审核。

## 订单规则

- 管理端代客建单后进入「待商家确认」，商家确认后才进入「待发货」。
- 待确认超过 24 小时未处理，订单自动取消，库存释放。
- 待发货超过 48 小时未发货，订单自动取消，库存释放。
- 已发货超过 7 天顾客未确认收货，订单自动完成。
- 已取消订单会从采购列表隐藏；旧订单不强制套用超时规则。

> 订单归属：管理端代客建单按手机号绑定 `phone-手机号`。顾客用「手机号登录」才能看到对应订单；仅微信 openid 登录且未绑定手机号时，不会自动关联手机号订单。

## 演示账号

- 顾客：`13800000001 / 123456`
- 商家：`13900000001 / 123456`
- 管理员：`13700000001 / 123456`

## 注意

- 顾客端不含在线支付；订单由管理端创建。
- 图搜暂未接入外部模型服务，使用本地匹配逻辑。
- 仓库不包含 `.env`、`node_modules`、`dist` 和云服务密钥。
