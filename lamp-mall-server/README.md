# LampMall 后端（CloudBase 同步 + 以图搜图代理）

本后端解决 Web 三端与两个微信小程序共享同一份云数据的问题喵。

## 启动

```bash
cd lamp-mall-server
npm install
npm start
```

默认端口 `8000`，Web 的 Vite 开发服务器通过 `/api` 代理到它喵。

## 配置

复制 `.env.example` 为 `.env`，填写：

```text
CLOUDBASE_APIKEY=服务端 API Key（不要提交）
SEARCH_API_BASE=朋友以图搜图服务的地址（可选）
```

没有 `SEARCH_API_BASE` 时，`/api/customer/search/image` 返回 503，不会伪造相似度喵。

## 接口

| 方法 | 路径 | 用途 |
| --- | --- | --- |
| GET | `/api/health` | 后端与云数据库状态 |
| GET | `/api/sync/pull` | 拉取全部业务集合 |
| GET | `/api/sync/pull/:collection` | 拉取单个集合 |
| POST | `/api/sync/push` | 增量写回，body `{ collection, changes, deletedIds }`，changes 项为 `{ id, base, doc }` |
| GET | `/api/customer/products` | 商品列表（朋友 handoff 约定） |
| GET | `/api/customer/search/health` | 以图搜图服务状态 |
| POST | `/api/customer/search/image` | 代理朋友的以图搜图服务 |

## 数据流

- Web 启动：`GET /api/sync/pull` → 写入浏览器 localStorage → 页面继续用现有本地逻辑。
- Web 任意写操作：localStorage 写入后自动 `POST /api/sync/push` 回云数据库。
- 小程序：继续走 `mall` 云函数，与后端读写同一套集合。

## 注意

- 后端持有服务端 API Key，绝对不要放进前端或提交到 GitHub喵。
- 同域部署时把 `/api` 反向代理到本服务；生产不要直接暴露 8000 端口喵。
- 当前同步是「整集合 upsert」，适合课程演示；正式多用户场景需要加事务、冲突处理和鉴权喵。
