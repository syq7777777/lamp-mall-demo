module.exports = {
  "version": 6,
  "users": [
    {
      "id": "u-cus-1",
      "name": "林小满",
      "phone": "13800000001",
      "role": "customer"
    },
    {
      "id": "u-cus-2",
      "name": "周一鸣",
      "phone": "13800000002",
      "role": "customer"
    },
    {
      "id": "u-cus-3",
      "name": "沈知遥",
      "phone": "13800000003",
      "role": "customer"
    },
    {
      "id": "u-mer-1",
      "name": "灯语家居",
      "phone": "13900000001",
      "role": "merchant",
      "merchantId": "m-01"
    },
    {
      "id": "u-mer-2",
      "name": "光年照明",
      "phone": "13900000002",
      "role": "merchant",
      "merchantId": "m-02"
    },
    {
      "id": "u-adm-1",
      "name": "平台审核员 · 周明",
      "phone": "13700000001",
      "role": "admin"
    }
  ],
  "addresses": [
    {
      "id": "addr-1",
      "customerId": "u-cus-1",
      "receiver": "林小满",
      "phone": "138****0001",
      "region": "浙江省 杭州市 西湖区",
      "detail": "文三路 478 号 华星时代广场 A 座 1203",
      "isDefault": true
    },
    {
      "id": "addr-2",
      "customerId": "u-cus-1",
      "receiver": "林小满",
      "phone": "138****0001",
      "region": "上海市 徐汇区",
      "detail": "漕溪北路 88 号 圣爱大厦 21F",
      "isDefault": false
    }
  ],
  "merchants": [
    {
      "id": "m-01",
      "brand": "灯语家居",
      "contactName": "沈予",
      "contactPhone": "13900000001",
      "licenseNo": "91330106MA2B7X5R1K",
      "licenseImage": "business-license",
      "categories": [
        "吊灯",
        "落地灯",
        "壁灯",
        "吸顶灯"
      ],
      "status": "approved",
      "submittedAt": "2026-08-01T02:12:00.000Z",
      "reviewedAt": "2026-08-03T02:12:00.000Z",
      "reviewNote": "资料齐全，主体与营业执照一致，准予入驻。",
      "history": [
        {
          "at": "2026-08-01T02:12:00.000Z",
          "action": "submit",
          "operator": "商家 · 沈予",
          "note": "首次提交入驻资质"
        },
        {
          "at": "2026-08-03T02:12:00.000Z",
          "action": "approve",
          "operator": "平台审核员 · A-07",
          "note": "资料齐全，主体与营业执照一致，准予入驻。"
        }
      ]
    },
    {
      "id": "m-02",
      "brand": "光年照明",
      "contactName": "陆行",
      "contactPhone": "13900000002",
      "licenseNo": "91310104MA1FR9T22Q",
      "licenseImage": "business-license",
      "categories": [
        "吊灯",
        "台灯",
        "射灯",
        "氛围灯",
        "户外灯"
      ],
      "status": "approved",
      "submittedAt": "2026-05-09T02:12:00.000Z",
      "reviewedAt": "2026-05-11T02:12:00.000Z",
      "reviewNote": "品牌授权书在有效期内，通过。",
      "history": [
        {
          "at": "2026-05-09T02:12:00.000Z",
          "action": "submit",
          "operator": "商家 · 陆行",
          "note": "首次提交入驻资质"
        },
        {
          "at": "2026-05-11T02:12:00.000Z",
          "action": "approve",
          "operator": "平台审核员 · A-07",
          "note": "品牌授权书在有效期内，通过。"
        }
      ]
    },
    {
      "id": "m-03",
      "brand": "木野灯饰",
      "contactName": "闻朝",
      "contactPhone": "13900000003",
      "licenseNo": "91440300MA5G1K7M3B",
      "licenseImage": "business-license",
      "categories": [
        "台灯",
        "壁灯"
      ],
      "status": "pending",
      "submittedAt": "2026-11-03T02:12:00.000Z",
      "reviewedAt": null,
      "reviewNote": null,
      "history": [
        {
          "at": "2026-11-03T02:12:00.000Z",
          "action": "submit",
          "operator": "商家 · 闻朝",
          "note": "首次提交入驻资质"
        }
      ]
    }
  ],
  "categories": [
    {
      "id": "pendant",
      "name": "吊灯",
      "en": "Pendant",
      "desc": "餐桌与岛台上方的主光"
    },
    {
      "id": "ceiling",
      "name": "吸顶灯",
      "en": "Ceiling",
      "desc": "卧室与过道的均匀照明"
    },
    {
      "id": "floor",
      "name": "落地灯",
      "en": "Floor",
      "desc": "客厅一角的氛围光源"
    },
    {
      "id": "table",
      "name": "台灯",
      "en": "Table",
      "desc": "书桌与床头的局部照明"
    },
    {
      "id": "wall",
      "name": "壁灯",
      "en": "Wall",
      "desc": "墙面洗光与阅读辅助"
    },
    {
      "id": "spot",
      "name": "射灯 / 筒灯",
      "en": "Spot",
      "desc": "重点照明与洗墙"
    },
    {
      "id": "strip",
      "name": "氛围灯",
      "en": "Ambient",
      "desc": "灯带与间接光"
    },
    {
      "id": "outdoor",
      "name": "户外灯",
      "en": "Outdoor",
      "desc": "庭院与入户照明"
    }
  ],
  "spus": [
    {
      "id": "spu-01",
      "merchantId": "m-01",
      "title": "极简锥形吊灯 · 哑光黑",
      "subtitle": "Ø40 / Ø50 口径可选，铝旋压成型灯罩",
      "brand": "灯语 LUMIERE",
      "categoryId": "pendant",
      "space": "餐厅",
      "style": "现代简约",
      "images": [
        "/img/pendant-cone.svg"
      ],
      "description": "一体旋压铝灯罩，内壁做亚光白处理，光线经二次反射后柔和下照，适合 1.4–1.8m 餐桌或中岛。吊线长度可在 30–150cm 之间无级调节。",
      "features": [
        "铝旋压一体成型，无焊缝",
        "内壁漫反射，防眩光 UGR<16",
        "三芯编织吊线，长度可调",
        "适配 E27 或集成 LED 模组"
      ],
      "skus": [
        {
          "id": "spu-01-sku-1",
          "spuId": "spu-01",
          "label": "12W · 3000K · Ø40cm · 铝合金",
          "spec": {
            "power": "12W",
            "colorTemp": "3000K",
            "size": "Ø40cm",
            "material": "铝合金"
          }
        },
        {
          "id": "spu-01-sku-2",
          "spuId": "spu-01",
          "label": "18W · 3000K · Ø50cm · 铝合金",
          "spec": {
            "power": "18W",
            "colorTemp": "3000K",
            "size": "Ø50cm",
            "material": "铝合金"
          }
        },
        {
          "id": "spu-01-sku-3",
          "spuId": "spu-01",
          "label": "18W · 4000K · Ø50cm · 铝合金",
          "spec": {
            "power": "18W",
            "colorTemp": "4000K",
            "size": "Ø50cm",
            "material": "铝合金"
          }
        }
      ],
      "status": "on_sale",
      "reviewNote": "图片清晰，参数完整，准予上架。",
      "createdAt": "2026-09-06T01:12:00.000Z",
      "updatedAt": "2026-10-31T08:12:00.000Z",
      "sales": 218
    },
    {
      "id": "spu-02",
      "merchantId": "m-02",
      "title": "玻璃球吊灯 · 三头错落",
      "subtitle": "手工吹制玻璃，三种球径组合",
      "brand": "光年 LIGHTYEAR",
      "categoryId": "pendant",
      "space": "餐厅",
      "style": "轻奢",
      "images": [
        "/img/pendant-globe.svg"
      ],
      "description": "手工吹制奶白玻璃球，灯体表面略带气泡肌理，点亮后呈暖白色光团。三头高度独立可调，适合 2–3 米挑高空间。",
      "features": [
        "手工吹制玻璃，个体略有差异",
        "三头独立调节高度",
        "铜质吊线，抗氧化处理",
        "2700K 暖光更贴身"
      ],
      "skus": [
        {
          "id": "spu-02-sku-1",
          "spuId": "spu-02",
          "label": "9W ×3 · 2700K · Ø45cm 组合 · 玻璃 + 铜",
          "spec": {
            "power": "9W ×3",
            "colorTemp": "2700K",
            "size": "Ø45cm 组合",
            "material": "玻璃 + 铜"
          }
        },
        {
          "id": "spu-02-sku-2",
          "spuId": "spu-02",
          "label": "12W ×3 · 3000K · Ø55cm 组合 · 玻璃 + 铜",
          "spec": {
            "power": "12W ×3",
            "colorTemp": "3000K",
            "size": "Ø55cm 组合",
            "material": "玻璃 + 铜"
          }
        }
      ],
      "status": "on_sale",
      "reviewNote": "图片清晰，参数完整，准予上架。",
      "createdAt": "2026-09-06T01:12:00.000Z",
      "updatedAt": "2026-10-31T08:12:00.000Z",
      "sales": 96
    },
    {
      "id": "spu-03",
      "merchantId": "m-01",
      "title": "线性餐厅吊灯 · 黄铜",
      "subtitle": "一字型长灯，桌面均匀布光",
      "brand": "灯语 LUMIERE",
      "categoryId": "pendant",
      "space": "餐厅",
      "style": "中古",
      "images": [
        "/img/pendant-linear.svg"
      ],
      "description": "1.2m 一字型灯体，三只玻璃灯球均布，适合长餐桌。黄铜色电镀层做了防指纹处理，日常只需干布擦拭。",
      "features": [
        "1.2m 长灯体，覆盖 6–8 人餐桌",
        "黄铜电镀，防指纹",
        "三只玻璃灯球可单独更换",
        "标配 1.5m 吊线"
      ],
      "skus": [
        {
          "id": "spu-03-sku-1",
          "spuId": "spu-03",
          "label": "8W ×3 · 3000K · 120cm · 黄铜 + 玻璃",
          "spec": {
            "power": "8W ×3",
            "colorTemp": "3000K",
            "size": "120cm",
            "material": "黄铜 + 玻璃"
          }
        },
        {
          "id": "spu-03-sku-2",
          "spuId": "spu-03",
          "label": "10W ×3 · 3000K · 150cm · 黄铜 + 玻璃",
          "spec": {
            "power": "10W ×3",
            "colorTemp": "3000K",
            "size": "150cm",
            "material": "黄铜 + 玻璃"
          }
        }
      ],
      "status": "on_sale",
      "reviewNote": "图片清晰，参数完整，准予上架。",
      "createdAt": "2026-09-06T01:12:00.000Z",
      "updatedAt": "2026-10-31T08:12:00.000Z",
      "sales": 54
    },
    {
      "id": "spu-04",
      "merchantId": "m-02",
      "title": "环形吊灯 · 悬浮光圈",
      "subtitle": "Ø80 大环，客厅挑高适用",
      "brand": "光年 LIGHTYEAR",
      "categoryId": "pendant",
      "space": "客厅",
      "style": "现代简约",
      "images": [
        "/img/pendant-ring.svg"
      ],
      "description": "一体弯折铝环，侧发光设计，从任何角度看都是一条干净的光线。适合挑高客厅与楼梯间。",
      "features": [
        "侧发光铝环，无频闪驱动",
        "Ø80 / Ø100 可选",
        "钢索吊装，可调 1–3m",
        "显色指数 Ra95"
      ],
      "skus": [
        {
          "id": "spu-04-sku-1",
          "spuId": "spu-04",
          "label": "36W · 4000K · Ø80cm · 铝合金",
          "spec": {
            "power": "36W",
            "colorTemp": "4000K",
            "size": "Ø80cm",
            "material": "铝合金"
          }
        },
        {
          "id": "spu-04-sku-2",
          "spuId": "spu-04",
          "label": "48W · 4000K · Ø100cm · 铝合金",
          "spec": {
            "power": "48W",
            "colorTemp": "4000K",
            "size": "Ø100cm",
            "material": "铝合金"
          }
        }
      ],
      "status": "on_sale",
      "reviewNote": "图片清晰，参数完整，准予上架。",
      "createdAt": "2026-09-06T01:12:00.000Z",
      "updatedAt": "2026-10-31T08:12:00.000Z",
      "sales": 31
    },
    {
      "id": "spu-05",
      "merchantId": "m-01",
      "title": "弧形落地灯 · 悬臂阅读灯",
      "subtitle": "大理石底座，长臂伸至沙发上方",
      "brand": "灯语 LUMIERE",
      "categoryId": "floor",
      "space": "客厅",
      "style": "现代简约",
      "images": [
        "/img/floor-arc.svg"
      ],
      "description": "2.1m 长臂可伸到沙发中央，灯头可 360° 转向。底座为 20kg 天然大理石，压得住重心。",
      "features": [
        "大理石配重底座",
        "灯头 360° 可调",
        "脚踏开关，线长 2.8m",
        "适配 E27 大螺口"
      ],
      "skus": [
        {
          "id": "spu-05-sku-1",
          "spuId": "spu-05",
          "label": "12W · 3000K · 高 210cm · 钢 + 大理石",
          "spec": {
            "power": "12W",
            "colorTemp": "3000K",
            "size": "高 210cm",
            "material": "钢 + 大理石"
          }
        },
        {
          "id": "spu-05-sku-2",
          "spuId": "spu-05",
          "label": "18W · 3000K · 高 210cm · 钢 + 大理石",
          "spec": {
            "power": "18W",
            "colorTemp": "3000K",
            "size": "高 210cm",
            "material": "钢 + 大理石"
          }
        }
      ],
      "status": "on_sale",
      "reviewNote": "图片清晰，参数完整，准予上架。",
      "createdAt": "2026-09-06T01:12:00.000Z",
      "updatedAt": "2026-10-31T08:12:00.000Z",
      "sales": 143
    },
    {
      "id": "spu-06",
      "merchantId": "m-01",
      "title": "布艺落地灯 · 米白鼓形",
      "subtitle": "柔光布罩，卧室床边不刺眼",
      "brand": "灯语 LUMIERE",
      "categoryId": "floor",
      "space": "卧室",
      "style": "北欧",
      "images": [
        "/img/floor-drum.svg"
      ],
      "description": "亚麻混纺灯罩，透光均匀，暖光从布纹里透出来。钢制灯杆做哑光米白喷涂，和浅色床品很搭。",
      "features": [
        "亚麻混纺灯罩，可拆洗",
        "三档触控调光",
        "哑光喷涂灯杆",
        "整灯高度 158cm"
      ],
      "skus": [
        {
          "id": "spu-06-sku-1",
          "spuId": "spu-06",
          "label": "9W · 2700K · 高 158cm · 布艺 + 钢",
          "spec": {
            "power": "9W",
            "colorTemp": "2700K",
            "size": "高 158cm",
            "material": "布艺 + 钢"
          }
        },
        {
          "id": "spu-06-sku-2",
          "spuId": "spu-06",
          "label": "12W · 3000K · 高 158cm · 布艺 + 钢",
          "spec": {
            "power": "12W",
            "colorTemp": "3000K",
            "size": "高 158cm",
            "material": "布艺 + 钢"
          }
        }
      ],
      "status": "on_sale",
      "reviewNote": "图片清晰，参数完整，准予上架。",
      "createdAt": "2026-09-06T01:12:00.000Z",
      "updatedAt": "2026-10-31T08:12:00.000Z",
      "sales": 187
    },
    {
      "id": "spu-07",
      "merchantId": "m-02",
      "title": "蘑菇台灯 · 奶油黄",
      "subtitle": "床头与书桌的小体积主光",
      "brand": "光年 LIGHTYEAR",
      "categoryId": "table",
      "space": "卧室",
      "style": "中古",
      "images": [
        "/img/table-mushroom.svg"
      ],
      "description": "一体注塑灯罩，光线从罩底均匀洒出。触控三档，最低一档适合起夜。",
      "features": [
        "触控三档调光",
        "Type-C 供电，可接充电宝",
        "灯罩可拆洗",
        "底座防滑硅胶"
      ],
      "skus": [
        {
          "id": "spu-07-sku-1",
          "spuId": "spu-07",
          "label": "6W · 2700K · Ø26cm · 注塑 + 金属",
          "spec": {
            "power": "6W",
            "colorTemp": "2700K",
            "size": "Ø26cm",
            "material": "注塑 + 金属"
          }
        },
        {
          "id": "spu-07-sku-2",
          "spuId": "spu-07",
          "label": "9W · 3000K · Ø30cm · 注塑 + 金属",
          "spec": {
            "power": "9W",
            "colorTemp": "3000K",
            "size": "Ø30cm",
            "material": "注塑 + 金属"
          }
        }
      ],
      "status": "on_sale",
      "reviewNote": "图片清晰，参数完整，准予上架。",
      "createdAt": "2026-09-06T01:12:00.000Z",
      "updatedAt": "2026-10-31T08:12:00.000Z",
      "sales": 402
    },
    {
      "id": "spu-08",
      "merchantId": "m-01",
      "title": "双头壁灯 · 阅读壁灯",
      "subtitle": "床头两侧可独立开合",
      "brand": "灯语 LUMIERE",
      "categoryId": "wall",
      "space": "卧室",
      "style": "日式",
      "images": [
        "/img/wall-sconce.svg"
      ],
      "description": "两只可旋转灯头，睡前阅读只开一侧，不打扰同床的人。暗装电盒，线不外露。",
      "features": [
        "双灯头独立开关",
        "灯头上下 90° 调节",
        "暗装接线，线不外露",
        "阻燃 ABS 灯体"
      ],
      "skus": [
        {
          "id": "spu-08-sku-1",
          "spuId": "spu-08",
          "label": "6W ×2 · 3000K · 宽 42cm · ABS + 铝",
          "spec": {
            "power": "6W ×2",
            "colorTemp": "3000K",
            "size": "宽 42cm",
            "material": "ABS + 铝"
          }
        },
        {
          "id": "spu-08-sku-2",
          "spuId": "spu-08",
          "label": "9W ×2 · 3000K · 宽 52cm · ABS + 铝",
          "spec": {
            "power": "9W ×2",
            "colorTemp": "3000K",
            "size": "宽 52cm",
            "material": "ABS + 铝"
          }
        }
      ],
      "status": "on_sale",
      "reviewNote": "图片清晰，参数完整，准予上架。",
      "createdAt": "2026-09-06T01:12:00.000Z",
      "updatedAt": "2026-10-31T08:12:00.000Z",
      "sales": 76
    },
    {
      "id": "spu-09",
      "merchantId": "m-02",
      "title": "轨道射灯 · 三头套装",
      "subtitle": "重点照明，洗墙与打画",
      "brand": "光年 LIGHTYEAR",
      "categoryId": "spot",
      "space": "客厅",
      "style": "工业",
      "images": [
        "/img/track-spot.svg"
      ],
      "description": "1m 轨道 + 三只可调射灯，24° 窄光束适合打画、打柜体。驱动内置，不占吊顶空间。",
      "features": [
        "24° 窄光束，3 只可独立调角",
        "内置驱动，无需外置电源",
        "Ra90 高显色",
        "轨道可拼接延长"
      ],
      "skus": [
        {
          "id": "spu-09-sku-1",
          "spuId": "spu-09",
          "label": "9W ×3 · 3000K · 1m 轨道 · 铝合金",
          "spec": {
            "power": "9W ×3",
            "colorTemp": "3000K",
            "size": "1m 轨道",
            "material": "铝合金"
          }
        },
        {
          "id": "spu-09-sku-2",
          "spuId": "spu-09",
          "label": "12W ×3 · 3500K · 1m 轨道 · 铝合金",
          "spec": {
            "power": "12W ×3",
            "colorTemp": "3500K",
            "size": "1m 轨道",
            "material": "铝合金"
          }
        }
      ],
      "status": "on_sale",
      "reviewNote": "图片清晰，参数完整，准予上架。",
      "createdAt": "2026-09-06T01:12:00.000Z",
      "updatedAt": "2026-10-31T08:12:00.000Z",
      "sales": 88
    },
    {
      "id": "spu-10",
      "merchantId": "m-01",
      "title": "超薄吸顶灯 · 三色调光",
      "subtitle": "卧室主灯，厚 2.8cm",
      "brand": "灯语 LUMIERE",
      "categoryId": "ceiling",
      "space": "卧室",
      "style": "现代简约",
      "images": [
        "/img/ceiling-flush.svg"
      ],
      "description": "超薄灯体贴顶安装，不压层高。三色调光，遥控切换 3000K/4000K/5700K。",
      "features": [
        "厚度仅 2.8cm",
        "三色调光 + 无极调亮度",
        "防蚊虫密封设计",
        "Ra85 显色"
      ],
      "skus": [
        {
          "id": "spu-10-sku-1",
          "spuId": "spu-10",
          "label": "24W · 3000-5700K · Ø45cm · ABS + 亚克力",
          "spec": {
            "power": "24W",
            "colorTemp": "3000-5700K",
            "size": "Ø45cm",
            "material": "ABS + 亚克力"
          }
        },
        {
          "id": "spu-10-sku-2",
          "spuId": "spu-10",
          "label": "36W · 3000-5700K · Ø60cm · ABS + 亚克力",
          "spec": {
            "power": "36W",
            "colorTemp": "3000-5700K",
            "size": "Ø60cm",
            "material": "ABS + 亚克力"
          }
        }
      ],
      "status": "on_sale",
      "reviewNote": "图片清晰，参数完整，准予上架。",
      "createdAt": "2026-09-06T01:12:00.000Z",
      "updatedAt": "2026-10-31T08:12:00.000Z",
      "sales": 512
    },
    {
      "id": "spu-11",
      "merchantId": "m-02",
      "title": "氛围灯带 · 5m 可裁剪",
      "subtitle": "柜下与床头背景的间接光",
      "brand": "光年 LIGHTYEAR",
      "categoryId": "strip",
      "space": "客厅",
      "style": "现代简约",
      "images": [
        "/img/strip-light.svg"
      ],
      "description": "5m 灯带带背胶，可沿柜体裁剪。2700K 暖光，显色 Ra90，适合做柜下与床头的间接照明。",
      "features": [
        "5m 长度，每 5cm 可裁剪",
        "3M 背胶，自带卡扣",
        "24V 安全电压",
        "Ra90 高显色"
      ],
      "skus": [
        {
          "id": "spu-11-sku-1",
          "spuId": "spu-11",
          "label": "12W/m · 2700K · 5m · 硅胶 + 铜箔",
          "spec": {
            "power": "12W/m",
            "colorTemp": "2700K",
            "size": "5m",
            "material": "硅胶 + 铜箔"
          }
        },
        {
          "id": "spu-11-sku-2",
          "spuId": "spu-11",
          "label": "9W/m · 3000K · 5m · 硅胶 + 铜箔",
          "spec": {
            "power": "9W/m",
            "colorTemp": "3000K",
            "size": "5m",
            "material": "硅胶 + 铜箔"
          }
        }
      ],
      "status": "on_sale",
      "reviewNote": "图片清晰，参数完整，准予上架。",
      "createdAt": "2026-09-06T01:12:00.000Z",
      "updatedAt": "2026-10-31T08:12:00.000Z",
      "sales": 356
    },
    {
      "id": "spu-12",
      "merchantId": "m-02",
      "title": "庭院柱灯 · 户外防水",
      "subtitle": "入户小径两侧的引导光",
      "brand": "光年 LIGHTYEAR",
      "categoryId": "outdoor",
      "space": "户外",
      "style": "现代简约",
      "images": [
        "/img/bollard.svg"
      ],
      "description": "压铸铝灯体，IP65 防水，适合入户小径。顶部玻璃罩做磨砂处理，光不刺眼。",
      "features": [
        "IP65 防水防尘",
        "压铸铝灯体，抗腐蚀喷涂",
        "埋地线长 1.2m",
        "附赠安装膨胀螺栓"
      ],
      "skus": [
        {
          "id": "spu-12-sku-1",
          "spuId": "spu-12",
          "label": "9W · 3000K · 高 60cm · 压铸铝",
          "spec": {
            "power": "9W",
            "colorTemp": "3000K",
            "size": "高 60cm",
            "material": "压铸铝"
          }
        },
        {
          "id": "spu-12-sku-2",
          "spuId": "spu-12",
          "label": "12W · 3000K · 高 80cm · 压铸铝",
          "spec": {
            "power": "12W",
            "colorTemp": "3000K",
            "size": "高 80cm",
            "material": "压铸铝"
          }
        }
      ],
      "status": "off_sale",
      "reviewNote": null,
      "createdAt": "2026-09-06T01:12:00.000Z",
      "updatedAt": "2026-10-31T08:12:00.000Z",
      "sales": 42
    },
    {
      "id": "spu-13",
      "merchantId": "m-01",
      "title": "藤编吊灯 · 手工编织",
      "subtitle": "客厅与民宿场景的季节款",
      "brand": "灯语 LUMIERE",
      "categoryId": "pendant",
      "space": "客厅",
      "style": "日式",
      "images": [
        "/img/pendant-cone.svg"
      ],
      "description": "手工藤编灯罩，光线从缝隙里透出来，形成细碎的影子。",
      "features": [
        "手工藤编，个体略有差异",
        "E27 灯头，可换灯泡",
        "吊线 1.5m"
      ],
      "skus": [
        {
          "id": "spu-13-sku-1",
          "spuId": "spu-13",
          "label": "12W · 3000K · Ø45cm · 藤编",
          "spec": {
            "power": "12W",
            "colorTemp": "3000K",
            "size": "Ø45cm",
            "material": "藤编"
          }
        },
        {
          "id": "spu-13-sku-2",
          "spuId": "spu-13",
          "label": "18W · 3000K · Ø55cm · 藤编",
          "spec": {
            "power": "18W",
            "colorTemp": "3000K",
            "size": "Ø55cm",
            "material": "藤编"
          }
        }
      ],
      "status": "draft",
      "reviewNote": null,
      "createdAt": "2026-09-06T01:12:00.000Z",
      "updatedAt": "2026-10-31T08:12:00.000Z",
      "sales": 0
    },
    {
      "id": "spu-14",
      "merchantId": "m-01",
      "title": "黄铜壁灯 · 单头",
      "subtitle": "玄关与走廊的洗墙灯",
      "brand": "灯语 LUMIERE",
      "categoryId": "wall",
      "space": "玄关",
      "style": "中古",
      "images": [
        "/img/wall-sconce.svg"
      ],
      "description": "半圆黄铜灯罩，光线向上洗墙，形成柔和的弧形光斑。",
      "features": [
        "实心黄铜，自然氧化",
        "上照式洗墙",
        "暗装接线"
      ],
      "skus": [
        {
          "id": "spu-14-sku-1",
          "spuId": "spu-14",
          "label": "6W · 2700K · Ø18cm · 黄铜",
          "spec": {
            "power": "6W",
            "colorTemp": "2700K",
            "size": "Ø18cm",
            "material": "黄铜"
          }
        },
        {
          "id": "spu-14-sku-2",
          "spuId": "spu-14",
          "label": "9W · 2700K · Ø22cm · 黄铜",
          "spec": {
            "power": "9W",
            "colorTemp": "2700K",
            "size": "Ø22cm",
            "material": "黄铜"
          }
        }
      ],
      "status": "pending",
      "reviewNote": null,
      "createdAt": "2026-09-06T01:12:00.000Z",
      "updatedAt": "2026-10-31T08:12:00.000Z",
      "sales": 0
    },
    {
      "id": "spu-15",
      "merchantId": "m-01",
      "title": "书房台灯 · 长臂读写",
      "subtitle": "已批准，等待上架",
      "brand": "灯语 LUMIERE",
      "categoryId": "table",
      "space": "书房",
      "style": "工业",
      "images": [
        "/img/floor-arc.svg"
      ],
      "description": "双臂长臂台灯，灯头可自由定位，适合绘图与阅读。",
      "features": [
        "双臂关节可调",
        "Ra95 高显色",
        "无频闪驱动"
      ],
      "skus": [
        {
          "id": "spu-15-sku-1",
          "spuId": "spu-15",
          "label": "9W · 4000K · 臂长 60cm · 钢",
          "spec": {
            "power": "9W",
            "colorTemp": "4000K",
            "size": "臂长 60cm",
            "material": "钢"
          }
        },
        {
          "id": "spu-15-sku-2",
          "spuId": "spu-15",
          "label": "12W · 4000K · 臂长 60cm · 钢",
          "spec": {
            "power": "12W",
            "colorTemp": "4000K",
            "size": "臂长 60cm",
            "material": "钢"
          }
        }
      ],
      "status": "approved",
      "reviewNote": "图片清晰，参数完整，准予上架。",
      "createdAt": "2026-09-06T01:12:00.000Z",
      "updatedAt": "2026-10-31T08:12:00.000Z",
      "sales": 0
    }
  ],
  "offers": [
    {
      "id": "offer-spu-01-1-1",
      "spuId": "spu-01",
      "skuId": "spu-01-sku-1",
      "merchantId": "m-01",
      "price": 659,
      "stock": 36,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-01-1-2",
      "spuId": "spu-01",
      "skuId": "spu-01-sku-1",
      "merchantId": "m-02",
      "price": 699,
      "stock": 33,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-01-2-1",
      "spuId": "spu-01",
      "skuId": "spu-01-sku-2",
      "merchantId": "m-01",
      "price": 899,
      "stock": 24,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-01-2-2",
      "spuId": "spu-01",
      "skuId": "spu-01-sku-2",
      "merchantId": "m-02",
      "price": 949,
      "stock": 21,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-01-3-1",
      "spuId": "spu-01",
      "skuId": "spu-01-sku-3",
      "merchantId": "m-01",
      "price": 929,
      "stock": 12,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-01-3-2",
      "spuId": "spu-01",
      "skuId": "spu-01-sku-3",
      "merchantId": "m-02",
      "price": 979,
      "stock": 9,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-02-1-1",
      "spuId": "spu-02",
      "skuId": "spu-02-sku-1",
      "merchantId": "m-02",
      "price": 1299,
      "stock": 18,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-02-2-1",
      "spuId": "spu-02",
      "skuId": "spu-02-sku-2",
      "merchantId": "m-02",
      "price": 1599,
      "stock": 9,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-03-1-1",
      "spuId": "spu-03",
      "skuId": "spu-03-sku-1",
      "merchantId": "m-01",
      "price": 1879,
      "stock": 15,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-03-2-1",
      "spuId": "spu-03",
      "skuId": "spu-03-sku-2",
      "merchantId": "m-01",
      "price": 2279,
      "stock": 8,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-04-1-1",
      "spuId": "spu-04",
      "skuId": "spu-04-sku-1",
      "merchantId": "m-02",
      "price": 2379,
      "stock": 7,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-04-2-1",
      "spuId": "spu-04",
      "skuId": "spu-04-sku-2",
      "merchantId": "m-02",
      "price": 2979,
      "stock": 4,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-05-1-1",
      "spuId": "spu-05",
      "skuId": "spu-05-sku-1",
      "merchantId": "m-01",
      "price": 1179,
      "stock": 22,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-05-1-2",
      "spuId": "spu-05",
      "skuId": "spu-05-sku-1",
      "merchantId": "m-02",
      "price": 1139,
      "stock": 19,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-05-2-1",
      "spuId": "spu-05",
      "skuId": "spu-05-sku-2",
      "merchantId": "m-01",
      "price": 1479,
      "stock": 14,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-05-2-2",
      "spuId": "spu-05",
      "skuId": "spu-05-sku-2",
      "merchantId": "m-02",
      "price": 1439,
      "stock": 11,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-06-1-1",
      "spuId": "spu-06",
      "skuId": "spu-06-sku-1",
      "merchantId": "m-01",
      "price": 519,
      "stock": 40,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-06-2-1",
      "spuId": "spu-06",
      "skuId": "spu-06-sku-2",
      "merchantId": "m-01",
      "price": 619,
      "stock": 30,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-07-1-1",
      "spuId": "spu-07",
      "skuId": "spu-07-sku-1",
      "merchantId": "m-02",
      "price": 329,
      "stock": 80,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-07-1-2",
      "spuId": "spu-07",
      "skuId": "spu-07-sku-1",
      "merchantId": "m-01",
      "price": 349,
      "stock": 77,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-07-2-1",
      "spuId": "spu-07",
      "skuId": "spu-07-sku-2",
      "merchantId": "m-02",
      "price": 399,
      "stock": 60,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-07-2-2",
      "spuId": "spu-07",
      "skuId": "spu-07-sku-2",
      "merchantId": "m-01",
      "price": 419,
      "stock": 57,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-08-1-1",
      "spuId": "spu-08",
      "skuId": "spu-08-sku-1",
      "merchantId": "m-01",
      "price": 369,
      "stock": 25,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-08-2-1",
      "spuId": "spu-08",
      "skuId": "spu-08-sku-2",
      "merchantId": "m-01",
      "price": 429,
      "stock": 18,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-09-1-1",
      "spuId": "spu-09",
      "skuId": "spu-09-sku-1",
      "merchantId": "m-02",
      "price": 779,
      "stock": 19,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-09-2-1",
      "spuId": "spu-09",
      "skuId": "spu-09-sku-2",
      "merchantId": "m-02",
      "price": 889,
      "stock": 11,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-10-1-1",
      "spuId": "spu-10",
      "skuId": "spu-10-sku-1",
      "merchantId": "m-01",
      "price": 299,
      "stock": 64,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-10-1-2",
      "spuId": "spu-10",
      "skuId": "spu-10-sku-1",
      "merchantId": "m-02",
      "price": 309,
      "stock": 61,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-10-2-1",
      "spuId": "spu-10",
      "skuId": "spu-10-sku-2",
      "merchantId": "m-01",
      "price": 399,
      "stock": 42,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-10-2-2",
      "spuId": "spu-10",
      "skuId": "spu-10-sku-2",
      "merchantId": "m-02",
      "price": 409,
      "stock": 39,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-11-1-1",
      "spuId": "spu-11",
      "skuId": "spu-11-sku-1",
      "merchantId": "m-02",
      "price": 189,
      "stock": 120,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-11-2-1",
      "spuId": "spu-11",
      "skuId": "spu-11-sku-2",
      "merchantId": "m-02",
      "price": 239,
      "stock": 96,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-12-1-1",
      "spuId": "spu-12",
      "skuId": "spu-12-sku-1",
      "merchantId": "m-02",
      "price": 459,
      "stock": 28,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-12-2-1",
      "spuId": "spu-12",
      "skuId": "spu-12-sku-2",
      "merchantId": "m-02",
      "price": 559,
      "stock": 16,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "active",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-13-1-1",
      "spuId": "spu-13",
      "skuId": "spu-13-sku-1",
      "merchantId": "m-01",
      "price": 719,
      "stock": 10,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "draft",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-13-2-1",
      "spuId": "spu-13",
      "skuId": "spu-13-sku-2",
      "merchantId": "m-01",
      "price": 879,
      "stock": 6,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "draft",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-14-1-1",
      "spuId": "spu-14",
      "skuId": "spu-14-sku-1",
      "merchantId": "m-01",
      "price": 419,
      "stock": 30,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "draft",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-14-2-1",
      "spuId": "spu-14",
      "skuId": "spu-14-sku-2",
      "merchantId": "m-01",
      "price": 519,
      "stock": 20,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "draft",
      "reviewNote": null,
      "submittedAt": "2026-10-28T02:12:00.000Z",
      "reviewedAt": "2026-10-30T02:12:00.000Z"
    },
    {
      "id": "offer-spu-15-1-1",
      "spuId": "spu-15",
      "skuId": "spu-15-sku-1",
      "merchantId": "m-01",
      "price": 539,
      "stock": 20,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "pending",
      "reviewNote": null,
      "submittedAt": "2026-11-04T07:12:00.000Z",
      "reviewedAt": null
    },
    {
      "id": "offer-spu-15-2-1",
      "spuId": "spu-15",
      "skuId": "spu-15-sku-2",
      "merchantId": "m-01",
      "price": 639,
      "stock": 12,
      "validFrom": "2026-10-16",
      "validTo": "2026-12-20",
      "status": "pending",
      "reviewNote": null,
      "submittedAt": "2026-11-04T07:12:00.000Z",
      "reviewedAt": null
    }
  ],
  "orders": [
    {
      "customerId": "u-cus-1",
      "customerName": "林小满",
      "address": {
        "receiver": "林小满",
        "phone": "138****0001",
        "region": "浙江省 杭州市 西湖区",
        "detail": "文三路 478 号 华星时代广场 A 座 1203"
      },
      "id": "ord-1001",
      "no": "LM202610280001",
      "merchantId": "m-01",
      "merchantName": "灯语家居",
      "items": [
        {
          "id": "item-spu-01-1-m-01",
          "spuId": "spu-01",
          "skuId": "spu-01-sku-2",
          "offerId": "offer-spu-01-2-1",
          "merchantId": "m-01",
          "merchantName": "灯语家居",
          "title": "极简锥形吊灯 · 哑光黑",
          "image": "/img/pendant-cone.svg",
          "skuLabel": "18W · 3000K · Ø50cm · 铝合金",
          "unitPrice": 897,
          "qty": 1,
          "reviewed": false
        },
        {
          "id": "item-spu-06-0-m-01",
          "spuId": "spu-06",
          "skuId": "spu-06-sku-1",
          "offerId": "offer-spu-06-1-1",
          "merchantId": "m-01",
          "merchantName": "灯语家居",
          "title": "布艺落地灯 · 米白鼓形",
          "image": "/img/floor-drum.svg",
          "skuLabel": "9W · 2700K · 高 158cm · 布艺 + 钢",
          "unitPrice": 519,
          "qty": 2,
          "reviewed": false
        }
      ],
      "amount": 1935,
      "status": "shipped",
      "payment": {
        "method": "wechat",
        "methodLabel": "微信支付",
        "transactionId": "PAY26110112120022",
        "amount": 1935,
        "paidAt": "2026-11-01T12:12:00.000Z",
        "sandbox": true
      },
      "payDeadline": null,
      "timeline": [
        {
          "at": "2026-11-01T12:12:00.000Z",
          "status": "created",
          "text": "提交订单，等待支付",
          "operator": "顾客"
        },
        {
          "at": "2026-11-01T12:12:00.000Z",
          "status": "paid",
          "text": "支付成功，等待商家确认",
          "operator": "微信支付"
        },
        {
          "at": "2026-11-02T01:12:00.000Z",
          "status": "pending_ship",
          "text": "商家确认订单，准备发货",
          "operator": "灯语家居"
        },
        {
          "at": "2026-11-03T06:12:00.000Z",
          "status": "shipped",
          "text": "商家已发货，顺丰 SF1483920011223",
          "operator": "灯语家居"
        }
      ],
      "ship": {
        "carrier": "顺丰速运",
        "trackingNo": "SF1483920011223",
        "voucher": "发货凭证 · 顺丰电子面单截图",
        "shippedAt": "2026-11-03T06:12:00.000Z"
      },
      "cancelReason": null,
      "createdAt": "2026-11-01T12:12:00.000Z",
      "updatedAt": "2026-11-03T06:12:00.000Z"
    },
    {
      "customerId": "u-cus-1",
      "customerName": "林小满",
      "address": {
        "receiver": "林小满",
        "phone": "138****0001",
        "region": "浙江省 杭州市 西湖区",
        "detail": "文三路 478 号 华星时代广场 A 座 1203"
      },
      "id": "ord-1002",
      "no": "LM202610270002",
      "merchantId": "m-01",
      "merchantName": "灯语家居",
      "items": [
        {
          "id": "item-spu-05-0-m-01",
          "spuId": "spu-05",
          "skuId": "spu-05-sku-1",
          "offerId": "offer-spu-05-1-1",
          "merchantId": "m-01",
          "merchantName": "灯语家居",
          "title": "弧形落地灯 · 悬臂阅读灯",
          "image": "/img/floor-arc.svg",
          "skuLabel": "12W · 3000K · 高 210cm · 钢 + 大理石",
          "unitPrice": 1179,
          "qty": 1,
          "reviewed": false
        }
      ],
      "amount": 1179,
      "status": "pending_ship",
      "payment": {
        "method": "alipay",
        "methodLabel": "支付宝",
        "transactionId": "PAY26110303120070",
        "amount": 1179,
        "paidAt": "2026-11-03T03:12:00.000Z",
        "sandbox": true
      },
      "payDeadline": null,
      "timeline": [
        {
          "at": "2026-11-03T03:12:00.000Z",
          "status": "created",
          "text": "提交订单，等待支付",
          "operator": "顾客"
        },
        {
          "at": "2026-11-03T03:12:00.000Z",
          "status": "paid",
          "text": "支付成功，等待商家确认",
          "operator": "支付宝"
        },
        {
          "at": "2026-11-04T02:12:00.000Z",
          "status": "pending_ship",
          "text": "商家确认订单，准备发货",
          "operator": "灯语家居"
        }
      ],
      "ship": null,
      "cancelReason": null,
      "createdAt": "2026-11-03T03:12:00.000Z",
      "updatedAt": "2026-11-04T02:12:00.000Z"
    },
    {
      "customerId": "u-cus-1",
      "customerName": "林小满",
      "address": {
        "receiver": "林小满",
        "phone": "138****0001",
        "region": "浙江省 杭州市 西湖区",
        "detail": "文三路 478 号 华星时代广场 A 座 1203"
      },
      "id": "ord-1003",
      "no": "LM202610200003",
      "merchantId": "m-01",
      "merchantName": "灯语家居",
      "items": [
        {
          "id": "item-spu-10-0-m-01",
          "spuId": "spu-10",
          "skuId": "spu-10-sku-1",
          "offerId": "offer-spu-10-1-1",
          "merchantId": "m-01",
          "merchantName": "灯语家居",
          "title": "超薄吸顶灯 · 三色调光",
          "image": "/img/ceiling-flush.svg",
          "skuLabel": "24W · 3000-5700K · Ø45cm · ABS + 亚克力",
          "unitPrice": 299,
          "qty": 1,
          "reviewed": true
        },
        {
          "id": "item-spu-08-0-m-01",
          "spuId": "spu-08",
          "skuId": "spu-08-sku-1",
          "offerId": "offer-spu-08-1-1",
          "merchantId": "m-01",
          "merchantName": "灯语家居",
          "title": "双头壁灯 · 阅读壁灯",
          "image": "/img/wall-sconce.svg",
          "skuLabel": "6W ×2 · 3000K · 宽 42cm · ABS + 铝",
          "unitPrice": 369,
          "qty": 1,
          "reviewed": true
        }
      ],
      "amount": 668,
      "status": "completed",
      "payment": {
        "method": "wechat",
        "methodLabel": "微信支付",
        "transactionId": "PAY26102711120081",
        "amount": 668,
        "paidAt": "2026-10-27T11:12:00.000Z",
        "sandbox": true
      },
      "payDeadline": null,
      "timeline": [
        {
          "at": "2026-10-27T11:12:00.000Z",
          "status": "created",
          "text": "提交订单，等待支付",
          "operator": "顾客"
        },
        {
          "at": "2026-10-27T11:12:00.000Z",
          "status": "paid",
          "text": "支付成功，等待商家确认",
          "operator": "微信支付"
        },
        {
          "at": "2026-10-28T01:12:00.000Z",
          "status": "pending_ship",
          "text": "商家确认订单，准备发货",
          "operator": "灯语家居"
        },
        {
          "at": "2026-10-29T07:12:00.000Z",
          "status": "shipped",
          "text": "商家已发货，中通 ZT9920031145",
          "operator": "灯语家居"
        },
        {
          "at": "2026-10-31T10:12:00.000Z",
          "status": "completed",
          "text": "顾客确认收货，订单完成",
          "operator": "顾客"
        }
      ],
      "ship": {
        "carrier": "中通快递",
        "trackingNo": "ZT9920031145",
        "voucher": "发货凭证 · 中通面单截图",
        "shippedAt": "2026-10-29T07:12:00.000Z"
      },
      "cancelReason": null,
      "createdAt": "2026-10-27T11:12:00.000Z",
      "updatedAt": "2026-10-31T10:12:00.000Z"
    },
    {
      "customerId": "u-cus-1",
      "customerName": "林小满",
      "address": {
        "receiver": "林小满",
        "phone": "138****0001",
        "region": "浙江省 杭州市 西湖区",
        "detail": "文三路 478 号 华星时代广场 A 座 1203"
      },
      "id": "ord-1004",
      "no": "LM202610240004",
      "merchantId": "m-01",
      "merchantName": "灯语家居",
      "items": [
        {
          "id": "item-spu-03-0-m-01",
          "spuId": "spu-03",
          "skuId": "spu-03-sku-1",
          "offerId": "offer-spu-03-1-1",
          "merchantId": "m-01",
          "merchantName": "灯语家居",
          "title": "线性餐厅吊灯 · 黄铜",
          "image": "/img/pendant-linear.svg",
          "skuLabel": "8W ×3 · 3000K · 120cm · 黄铜 + 玻璃",
          "unitPrice": 1879,
          "qty": 1,
          "reviewed": false
        }
      ],
      "amount": 1879,
      "status": "cancelled",
      "payment": null,
      "payDeadline": "2026-10-31T04:12:00.000Z",
      "timeline": [
        {
          "at": "2026-10-31T04:12:00.000Z",
          "status": "created",
          "text": "提交订单，等待支付",
          "operator": "顾客"
        },
        {
          "at": "2026-10-31T04:12:00.000Z",
          "status": "cancelled",
          "text": "支付超时，订单自动取消，库存已释放",
          "operator": "系统"
        }
      ],
      "ship": null,
      "cancelReason": "支付超时，订单自动取消，库存已释放",
      "createdAt": "2026-10-31T04:12:00.000Z",
      "updatedAt": "2026-10-31T04:12:00.000Z"
    },
    {
      "customerId": "u-cus-1",
      "customerName": "林小满",
      "address": {
        "receiver": "林小满",
        "phone": "138****0001",
        "region": "浙江省 杭州市 西湖区",
        "detail": "文三路 478 号 华星时代广场 A 座 1203"
      },
      "id": "ord-1005",
      "no": "LM202610290005",
      "merchantId": "m-01",
      "merchantName": "灯语家居",
      "items": [
        {
          "id": "item-spu-07-0-m-01",
          "spuId": "spu-07",
          "skuId": "spu-07-sku-1",
          "offerId": "offer-spu-07-1-2",
          "merchantId": "m-01",
          "merchantName": "灯语家居",
          "title": "蘑菇台灯 · 奶油黄",
          "image": "/img/table-mushroom.svg",
          "skuLabel": "6W · 2700K · Ø26cm · 注塑 + 金属",
          "unitPrice": 349,
          "qty": 1,
          "reviewed": false
        }
      ],
      "amount": 349,
      "status": "pending_payment",
      "payment": null,
      "payDeadline": "2026-11-05T08:17:07.503Z",
      "timeline": [
        {
          "at": "2026-11-05T08:02:07.503Z",
          "status": "created",
          "text": "提交订单，等待支付",
          "operator": "顾客"
        }
      ],
      "ship": null,
      "cancelReason": null,
      "createdAt": "2026-11-05T08:02:07.503Z",
      "updatedAt": "2026-11-05T08:02:07.503Z"
    }
  ],
  "reviews": [
    {
      "id": "rev-1",
      "orderId": "ord-1003",
      "orderItemId": "item-spu-10-0-m-01",
      "spuId": "spu-10",
      "customerId": "u-cus-1",
      "customerName": "林小满",
      "rating": 5,
      "content": "灯体真的很薄，卧室层高只有 2.6m 也不压抑，遥控切暖光很顺。",
      "createdAt": "2026-11-01T02:12:00.000Z",
      "status": "visible"
    },
    {
      "id": "rev-2",
      "orderId": "ord-1003",
      "orderItemId": "item-spu-08-0-m-01",
      "spuId": "spu-08",
      "customerId": "u-cus-1",
      "customerName": "林小满",
      "rating": 4,
      "content": "两侧独立开关很实用，就是安装需要预留暗盒，装修时要注意。",
      "createdAt": "2026-11-02T01:12:00.000Z",
      "status": "visible"
    }
  ]
}
