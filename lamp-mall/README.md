# LUMINA 灯具商城 · 前端（顾客端 + 商家端 + 平台管理端）

《灯具商城需求分析报告》课程作业（第 28 组）的前端实现：**React 19 + TypeScript + Vite**，
不依赖后端，内置可持久化的 Mock 数据、可解释的「以图搜图」以及**模拟在线收银台**。

> 范围：**顾客端**、**商家端工作台** 与 **平台管理端** 三个独立前端入口。
> 审核流程走真实的三端链路：商家提交 → 平台审核 → 顾客可见/可下单。
> 布局为响应式网页（桌面 / 平板 / 手机自适应），不再套固定宽度的手机壳。

> 支付说明：支付页是**前端模拟收银台**（微信 / 支付宝 / 银行卡三种方式），
> 不会发起真实扣款。真实支付必须由服务端创建预支付单并由第三方回调验签，详见下文。

---

## 快速开始

```bash
cd lamp-mall
npm install        # 已配置 npmmirror 源，若网络慢可复用缓存：npm install --prefer-offline
npm run dev        # 打开 http://localhost:5173
```

其它命令：

```bash
npm run build      # 类型检查 + 生产构建（产物在 dist/）
npm run preview    # 预览构建产物
npm run lint       # oxlint
```

推荐 Node.js ≥ 20（开发验证使用 Node 24 + npm 11）。

> 打不开页面时：先确认 `npm run dev` 的终端还开着（关掉终端或结束进程后服务就停了），
> 再访问终端里打印的地址；Windows 下也可以直接双击项目根目录的 `start-dev.cmd` 启动。
> 默认端口 5173，若被占用 Vite 会自动换端口，以终端输出为准。

## 三个独立入口

顾客端、商家端与平台管理端是**三个独立的网页链接**，各自独立路由、独立登录、互不内嵌：

| 端 | 开发地址 | 生产构建产物 | 路由方式 |
| --- | --- | --- | --- |
| 顾客端 | `http://localhost:5173/` | `dist/index.html` | BrowserRouter（`/product/:id` 等需服务端 SPA 回退） |
| 商家端 | `http://localhost:5173/merchant/` | `dist/merchant/index.html` | HashRouter（`/merchant/#/products`，刷新不依赖服务端配置） |
| 平台管理端 | `http://localhost:5173/admin/` | `dist/admin/index.html` | HashRouter（`/admin/#/merchants`，刷新不依赖服务端配置） |

- 三个端之间**没有互相跳转的导航**，只能直接打开对应链接；页面风格与数据边界各自独立。
- **登录状态也完全独立**：分别使用 `lumina.mall.session.customer.v1`、
  `lumina.mall.session.merchant.v1`、`lumina.mall.session.admin.v1`，同一个浏览器可以
  同时登录顾客、商家与管理员，互不顶号；角色不匹配的账号在登录时直接拒绝（`WRONG_APP`）。
- 三端共用同一份本地演示数据（`localStorage`），所以平台审核通过后商家能上架、顾客能检索到。

## 局域网访问（让别的电脑打开）

开发服务器已在 `vite.config.ts` 里配置 `host: '0.0.0.0'`，会监听所有网卡，同一局域网内的其他电脑
可以直接用本机 IPv4 地址访问（手机连同一 Wi-Fi 也可以）：

```text
http://<本机IPv4>:5173/            顾客端
http://<本机IPv4>:5173/merchant/   商家端
http://<本机IPv4>:5173/admin/      平台管理端
```

当前这台电脑的 WLAN 地址是 `10.252.97.27`，即：

- `http://10.252.97.27:5173/`
- `http://10.252.97.27:5173/merchant/`
- `http://10.252.97.27:5173/admin/`

IP 可能会随网络变化，`ipconfig` 或双击 `start-dev.cmd` 的启动提示里都能看到最新地址。
若其他电脑仍打不开，通常是 Windows 防火墙拦截了 Node：

1. 首次启动时在弹窗里勾选「专用网络 / 公用网络」并允许访问；
2. 或在「Windows Defender 防火墙 → 允许应用通过防火墙」里给 Node.js 放行；
3. 需要固定端口时也可以手动加一条 TCP 5173 的入站规则（需要管理员权限）。

> 说明：三端共用的是**同一浏览器**的 localStorage。别的电脑打开后拿到的是各自的初始演示数据，
> 不会和本机实时共享订单/审核结果；如果需要多台电脑共享同一份数据，必须接真实后端。
>
> 跨公网（不同网络、异地）访问没有开启：需要把 `npm run build` 产物部署到静态托管 / 学校服务器，
> 或用内网穿透工具；直接暴露本机开发服务器不适合长期使用。

## 演示账号

| 角色 | 手机号 | 密码 | 说明 |
| --- | --- | --- | --- |
| 顾客 | `13800000001` | `123456` | 林小满，已有待支付、待发货、已发货、已完成、已取消订单 |
| 商家 | `13900000001` | `123456` | 灯语家居（资质已通过） |
| 平台管理员 | `13700000001` | `123456` | 平台审核员 · 周明 |

登录页提供「一键体验」按钮，也可以先不登录浏览公开商品。数据保存在浏览器 `localStorage`，
「我的 → 重置演示数据」可恢复到初始样例。

## 顾客端微信小程序（配套交付）

除三端网页版外，仓库根目录的 `lamp-mall-miniprogram/` 是**顾客端微信小程序**（原生 WXML/WXSS/JS，
无需 npm 安装或构建）：首页、搜索、以图搜图、商品详情与多商家报价、确认订单、模拟收银台、订单与评价、
地址与登录，共 10 个页面，数据与网页版同源（`data/seed.json`）。

使用方式：微信开发者工具「导入项目」→ 选择 lamp-mall-miniprogram/ → AppID 已配置为
wxac4ee1288fa62825（也可换成自己的）→ 编译即可。默认是本地演示模式（账号 13800000001 / 123456）；
在 config.js 填入云开发环境 ID 后切换为云端模式，同一微信账号换手机可同步订单/地址/评价。
详细说明与验证记录见 [lamp-mall-miniprogram/README.md](../lamp-mall-miniprogram/README.md)。

> 小程序只覆盖顾客端；商家端与平台管理端继续使用网页版。支付始终是模拟收银台，
> 不接微信支付、不需要营业执照或商户号。

## 已实现的主流程

**顾客端**

- 首页：品类 / 空间入口、推荐与热销排序、多商家报价筛选
- 搜索：关键词、品类、空间、风格、色温、功率、价格区间与排序（FR-CUS-002）
- 以图搜图：上传 / 拖拽 / 示例图，颜色 + 纹理 + 轮廓布局特征，Top-5 候选，
  仅召回「已上架 + 有效报价 + 有库存」的 SKU（FR-CUS-003、第 6 节）
- 详情：图集、参数、按 SKU 展示**所有商家的报价**，可切换报价下单（FR-CUS-004）
- 下单与支付：核价、库存校验、成交快照、幂等提交 → 订单「待支付」→ **模拟收银台**
  （微信 / 支付宝 / 银行卡，倒计时 15 分钟）→ 支付成功进入「待确认」（FR-CUS-007 / BR-05）
- 支付超时：15 分钟内未支付自动取消并释放库存，超时订单不能再支付
- 订单：列表与详情、支付信息、时间线、发货凭证、取消、确认收货（FR-CUS-008）
- 评价：仅已完成订单的实际购买顾客可评价，每项只能评一次（FR-CUS-009 / BR-06）
- 我的：收货地址增删改、演示数据重置、切换账号

**商家端**

- 资质入驻：提交主体信息、审核状态与审核记录、驳回后重提（FR-MER-001）
- 商品管理：SPU 列表 / 展开查看每个 SKU 的**全部商家报价** / 草稿 → 送审 → 上架 / 下架（FR-MER-002~005）
- 规格与报价：按 SKU 维护价格、库存、有效期，草稿 → 送审 → 生效（FR-MER-004）
- 订单履约：确认（仅已支付订单）、拒绝（填原因并释放库存/模拟退款）、上传运单与发货凭证（FR-MER-006~007）
- 经营概览：在售 / 待审 / 待支付 / 待发货 / 成交额与最近订单

**平台管理端**

- 审核概览：三类待办队列、订单状态分布、已支付 GMV、最近审计动态（FR-ADM-010）
- 商家资质审核：查看主体与材料、通过/驳回并写意见，记录审核人与时间（FR-ADM-002）
- 商品审核：查看图文、灯具属性与 SKU，通过后才允许提交报价与上架（FR-ADM-003）
- 报价审核：审核价格/库存/有效期，通过时旧生效报价原子失效（FR-ADM-004 / BR-04）
- 订单管理：全局订单与搜索、订单快照查看、平台介入取消并释放库存（FR-ADM-007）
- 账号权限：按角色查看账号，禁用/恢复非管理员账号，登录与已登录请求都会被拦截（FR-ADM-001）
- 评价管理：隐藏/恢复违规评价（FR-ADM-008，P1）
- 审计日志：所有审核、订单介入、账号与评价处置均记录操作者、时间、前后状态与意见（NFR-008）

**跨端一致性规则（在 `src/api/index.ts` 中集中实现）**

- BR-01 资质未通过不能提交商品与报价
- BR-03 前台只展示「商家有效 + 商品已上架 + 报价生效未过期 + 有库存」
- BR-04 同一商家同一 SKU 新报价通过时旧报价自动失效
- BR-05 下单写入成交快照，历史订单不随调价重算
- BR-06 仅已完成订单的实际购买顾客可评价，且不可重复评价
- 支付：只有「待支付」订单可支付；未支付不可履约；超时自动取消并释放库存
- 权限：顾客 / 商家 / 管理员互不越权，管理端接口仅管理员可用；禁用账号无法登录
- 角色越权访问统一返回 `PERMISSION_DENIED`

## 以图搜图说明

当前实现是**可解释的轻量基线**，不是深度视觉模型：

1. 图片校验（格式 / ≤ 8MB / 可解码）
2. 48×48 采样后抽取三组特征：颜色直方图（3×8，忽略深色背景）、4×4 边缘纹理、
   6×6 亮度布局（去均值）
3. 余弦相似度加权（颜色 34% / 纹理 28% / 轮廓 38%），同批候选内归一化后取 Top-5
4. 业务过滤复用同一份 `sellableSkus`，保证列表、详情、图搜口径一致

替换真实图搜服务时，只需改 `src/lib/imageSearch.ts` 的 `extractFromFile` 与相似度函数，
页面与业务过滤逻辑无需改动。

## 接口预留（接后端时改这里）

所有数据访问集中在 `src/api/index.ts`，页面不直接读数据库结构：

```ts
export const USE_REMOTE = false      // 切成 true 走 /api
export const REMOTE_BASE = '/api'
export async function request<T>(path, init) // 统一错误体：{ code, message }
```

`src/api/db.ts` 是本地 mock 存储（localStorage，带版本号），换成真实后端时整文件可删除。
`src/types.ts` 中的类型即接口契约：

| 模块 | 方法 |
| --- | --- |
| 认证 | `configureSessionScope`、`login`、`logout`、`currentUser`（按入口声明的顾客/商家作用域读写独立会话） |
| 目录 | `getCategories`、`searchProducts`、`getProduct`、`getRelated`、`getImageSearchCandidates` |
| 订单 | `createOrder`、`payOrder`、`listMyOrders`、`getOrder`、`cancelOrder`、`confirmReceipt`、`submitReview` |
| 地址 | `listAddresses`、`saveAddress`、`removeAddress` |
| 商家 | `getMerchantContext`、`submitQualification`、`listMerchantProducts`、`saveProductDraft`、`submitProductForReview`、`setProductOnSale`、`listMerchantOffers`、`upsertOffer`、`submitOfferForReview`、`listMerchantOrders`、`merchantConfirmOrder`、`merchantRejectOrder`、`merchantShipOrder`、`getMerchantDashboard` |
| 管理端 | `getAdminStats`、`listAdminMerchants`、`reviewMerchant`、`listAdminProducts`、`reviewProduct`、`listAdminOffers`、`reviewOffer`、`listAdminOrders`、`adminCancelOrder`、`listAdminUsers`、`setUserStatus`、`listAdminReviews`、`setReviewVisibility`、`listAuditLogs` |

## 接真实在线支付

当前 `payOrder` 只是**模拟**：校验订单、金额与有效期后写入 `payment` 记录并把订单置为「待确认」。
真实接入时不能沿用这个前端实现，建议按下面的责任边界改：

1. 后端创建预支付单（如微信 Native 下单 / 支付宝预下单），返回 `prepay_id` 或支付二维码；
2. 前端 `payOrder` 改为调用该接口，展示服务端下发的二维码，**不再直接改订单状态**；
3. 第三方异步回调到后端，后端验签 + 校验金额 + 幂等更新订单为「已支付」，再写入 `payment`；
4. 前端轮询或 WebSocket 订阅订单状态，支付成功后跳转订单详情；
5. 退款、对账、超时关单同理放在服务端，超时关单不能依赖浏览器计时器。

`src/api/index.ts` 已预留 `request()` 与 `USE_REMOTE`，`src/types.ts` 的 `PaymentRecord`
字段（`method` / `transactionId` / `amount` / `paidAt` / `sandbox`）可直接映射真实支付单。

## 目录结构

```
index.html                  # 顾客端入口
merchant/index.html         # 商家端入口
admin/index.html            # 平台管理端入口
src/
  customer-main.tsx         # 顾客端挂载（BrowserRouter）
  merchant-main.tsx         # 商家端挂载（HashRouter）
  admin-main.tsx            # 管理端挂载（HashRouter）
  apps/MerchantApp.tsx      # 商家端路由与登录态守卫
  apps/AdminApp.tsx         # 管理端路由与登录态守卫
  App.tsx                   # 顾客端路由
  api/                      # 统一数据访问（mock 实现 + 真实请求预留，含审核与审计）
  components/               # 图标、站点外壳、商品卡、通用弹层
  data/seed.ts              # 初始样例数据（含待审商家/商品/报价与审计日志）
  lib/                      # 可售规则、格式化、以图搜图、图片上传压缩
  pages/
    customer/               # 首页、搜索、图搜、详情、结算、收银台、订单、评价、我的
    merchant/               # 工作台、资质、商品、SKU/报价、订单履约
    admin/                  # 概览、资质/商品/报价审核、订单、评价、账号、审计
    Login.tsx               # 三端共用，按 mode 渲染对应登录页
  state/                    # 登录态、Toast、useAsync
  styles/                   # tokens + 顾客端 / 商家端 / 管理端 / 响应式布局
public/img/                 # 本地生成的灯具 SVG 素材（离线可用）
```

## 验证记录

- `tsc --noEmit`（strict）通过，`vite build` 通过（三入口产物：`dist/index.html`、
  `dist/merchant/index.html`、`dist/admin/index.html`）
- **72 项业务规则断言**通过：三端鉴权与隔离、下单扣库存、幂等、支付（方式/交易号/重复支付/超时取消）、
  资质/商品/报价审核与驳回意见校验、平台取消订单释放库存、禁用账号拦截、审计日志落库、
  评价唯一性、商品上新到顾客可检索的完整链路
- **26 项真实点击交互**通过：收银台支付并跳转、商家发货、顾客收货与评价、筛选、SKU 报价展开、
  商品图片上传预览、三端入口分离、三端同时登录互不覆盖、管理端审核概览与审计页
- 响应式核对：1440 / 1024 / 390 三档宽度逐页截图检查（顶栏、双列详情、收银台、底部导航）

## 已知边界

- 在线支付为**模拟收银台**，无真实扣款 / 退款；不接第三方商户号
- 管理端未做报价金额上下限配置（FR-ADM-005）、分类/公告运营配置（FR-ADM-009）与顾客详情管理；
  账号权限只做禁用/恢复，不支持角色变更
- 图片上传仅做前端校验与压缩，图片以 data URL 存放在 localStorage；真实系统应上传对象存储
  并在数据库中只保存 URL；发货凭证与资质材料均为占位文本
- 数据集与指标（Recall@5、P95）未做离线评测，仅为交互演示
- 生产部署：商家端与管理端为独立目录入口且使用 hash 路由，无需服务端重写；顾客端若需要直接访问
  `/orders/xxx`、`/product/xxx` 等深链，需给 `index.html` 配置 SPA history 回退
