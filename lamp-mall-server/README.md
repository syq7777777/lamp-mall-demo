# LampMall 后端（CloudBase 同步 / 上传 / 采集）

为管理端 Web 和两个微信小程序提供共享数据、图片上传、媒体代理和商品采集接口。

## 启动

```bash
cd lamp-mall-server
npm install
npm start
```

默认端口 `8000`。管理端 Vite 会把 `/api`、`/media` 代理到这里。

## 配置

复制 `.env.example` 为 `.env`：

```text
PORT=8000
CLOUDBASE_ENV=云环境 ID
CLOUDBASE_APIKEY=服务端 API Key（不要提交）
SEARCH_API_BASE=可选，朋友的以图搜图服务地址
```

`SEARCH_API_BASE` 为空时，图搜代理接口返回 503，不会伪造相似度。

## 接口

| 方法 | 路径 | 用途 |
| --- | --- | --- |
| GET | `/api/health` | 后端与云数据库状态 |
| GET | `/api/sync/pull` | 拉取全部业务集合 |
| GET | `/api/sync/pull/:collection` | 拉取单个集合 |
| POST | `/api/sync/push` | 增量写入 `{ collection, changes, deletedIds }` |
| POST | `/api/upload` | 上传管理端压缩图片到云存储 |
| GET | `/api/media?fileId=` | 把云文件 ID 重定向到临时 URL |
| POST | `/api/collect` | 抓取公网商品页标题、图片、描述、价格 |
| GET | `/api/customer/products` | 商品列表 |
| GET | `/api/customer/search/health` | 图搜服务状态 |
| POST | `/api/customer/search/image` | 代理朋友的图搜服务（可选） |

## 说明

- 管理端同步：启动拉取云库 → 写浏览器 localStorage → 业务操作后自动增量 push。
- 小程序继续走 `mall` 云函数，与后端读写同一套集合。
- 顾客端无在线支付，订单由管理端创建。
- 服务端 API Key 只放 `.env`，绝对不要放进前端或提交到 GitHub。
- 当前同步是 upsert 模型，适合课程演示；生产需要事务、冲突处理和鉴权。
