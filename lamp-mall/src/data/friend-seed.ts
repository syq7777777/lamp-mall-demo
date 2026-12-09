import type { Merchant, Offer, Spu, User } from '../types'

export const friendMerchants = [
  {
    "id": "m-f1",
    "brand": "吊灯馆",
    "contactName": "林馆主",
    "contactPhone": "13900000011",
    "licenseNo": "91330106FRIEND0001",
    "licenseImage": "business-license",
    "categories": [
      "吊灯"
    ],
    "status": "approved",
    "submittedAt": "2026-12-09T12:00:00.000Z",
    "reviewedAt": "2026-12-09T12:00:00.000Z",
    "reviewNote": "朋友数据库导入，资料齐全，准予入驻。",
    "history": [
      {
        "at": "2026-12-09T12:00:00.000Z",
        "action": "submit",
        "operator": "商家 · 林馆主",
        "note": "朋友数据库导入"
      },
      {
        "at": "2026-12-09T12:00:00.000Z",
        "action": "approve",
        "operator": "平台审核员 · 周明",
        "note": "资料齐全，准予入驻。"
      }
    ]
  },
  {
    "id": "m-f2",
    "brand": "壁灯馆",
    "contactName": "陈馆主",
    "contactPhone": "13900000012",
    "licenseNo": "91330106FRIEND0002",
    "licenseImage": "business-license",
    "categories": [
      "壁灯"
    ],
    "status": "approved",
    "submittedAt": "2026-12-09T12:00:00.000Z",
    "reviewedAt": "2026-12-09T12:00:00.000Z",
    "reviewNote": "朋友数据库导入，资料齐全，准予入驻。",
    "history": [
      {
        "at": "2026-12-09T12:00:00.000Z",
        "action": "submit",
        "operator": "商家 · 陈馆主",
        "note": "朋友数据库导入"
      },
      {
        "at": "2026-12-09T12:00:00.000Z",
        "action": "approve",
        "operator": "平台审核员 · 周明",
        "note": "资料齐全，准予入驻。"
      }
    ]
  },
  {
    "id": "m-f3",
    "brand": "氛围灯馆",
    "contactName": "周馆主",
    "contactPhone": "13900000013",
    "licenseNo": "91330106FRIEND0003",
    "licenseImage": "business-license",
    "categories": [
      "台灯",
      "落地灯",
      "筒射灯"
    ],
    "status": "approved",
    "submittedAt": "2026-12-09T12:00:00.000Z",
    "reviewedAt": "2026-12-09T12:00:00.000Z",
    "reviewNote": "朋友数据库导入，资料齐全，准予入驻。",
    "history": [
      {
        "at": "2026-12-09T12:00:00.000Z",
        "action": "submit",
        "operator": "商家 · 周馆主",
        "note": "朋友数据库导入"
      },
      {
        "at": "2026-12-09T12:00:00.000Z",
        "action": "approve",
        "operator": "平台审核员 · 周明",
        "note": "资料齐全，准予入驻。"
      }
    ]
  }
] as Merchant[]
export const friendUsers = [
  {
    "id": "u-f1",
    "name": "吊灯馆",
    "phone": "13900000011",
    "role": "merchant",
    "merchantId": "m-f1"
  },
  {
    "id": "u-f2",
    "name": "壁灯馆",
    "phone": "13900000012",
    "role": "merchant",
    "merchantId": "m-f2"
  },
  {
    "id": "u-f3",
    "name": "氛围灯馆",
    "phone": "13900000013",
    "role": "merchant",
    "merchantId": "m-f3"
  }
] as User[]
export const friendSpus = [
  {
    "id": "spu-f01",
    "merchantId": "m-f1",
    "title": "主卧室床头吊灯现代简约轻奢餐厅灯设计感水晶小吊灯客厅背景墙灯",
    "subtitle": "朋友精选 · 吊灯",
    "brand": "吊灯馆",
    "categoryId": "pendant",
    "space": "餐厅",
    "style": "现代简约",
    "images": [
      "/assets/friend-products/SPU001_main.jpg"
    ],
    "description": "主卧室床头吊灯现代简约轻奢餐厅灯设计感水晶小吊灯客厅背景墙灯，朋友数据库精选商品。",
    "features": [
      "朋友数据库导入",
      "真实商品图",
      "标准款配置"
    ],
    "skus": [
      {
        "id": "spu-f01-sku-1",
        "spuId": "spu-f01",
        "label": "标准款 · 3000K · 基础材质",
        "spec": {
          "power": "12W",
          "colorTemp": "3000K",
          "size": "标准",
          "material": "金属"
        }
      }
    ],
    "status": "on_sale",
    "reviewNote": "朋友数据库导入，准予上架。",
    "createdAt": "2026-12-09T12:00:00.000Z",
    "updatedAt": "2026-12-09T12:00:00.000Z",
    "sales": 30,
    "initialPrice": 699
  },
  {
    "id": "spu-f02",
    "merchantId": "m-f1",
    "title": "中式侘寂风吊灯复古简约餐厅民宿饭店火锅店禅意茶室中式藤艺灯具",
    "subtitle": "朋友精选 · 吊灯",
    "brand": "吊灯馆",
    "categoryId": "pendant",
    "space": "餐厅",
    "style": "现代简约",
    "images": [
      "/assets/friend-products/SPU002_main.jpg"
    ],
    "description": "中式侘寂风吊灯复古简约餐厅民宿饭店火锅店禅意茶室中式藤艺灯具，朋友数据库精选商品。",
    "features": [
      "朋友数据库导入",
      "真实商品图",
      "标准款配置"
    ],
    "skus": [
      {
        "id": "spu-f02-sku-1",
        "spuId": "spu-f02",
        "label": "标准款 · 3000K · 基础材质",
        "spec": {
          "power": "12W",
          "colorTemp": "3000K",
          "size": "标准",
          "material": "金属"
        }
      }
    ],
    "status": "on_sale",
    "reviewNote": "朋友数据库导入，准予上架。",
    "createdAt": "2026-12-09T12:00:00.000Z",
    "updatedAt": "2026-12-09T12:00:00.000Z",
    "sales": 33,
    "initialPrice": 699
  },
  {
    "id": "spu-f03",
    "merchantId": "m-f1",
    "title": "全铜客厅吊灯北欧魔豆玻璃餐厅卧室灯led全光谱简约分子家装灯饰",
    "subtitle": "朋友精选 · 吊灯",
    "brand": "吊灯馆",
    "categoryId": "pendant",
    "space": "餐厅",
    "style": "现代简约",
    "images": [
      "/assets/friend-products/SPU003_main.jpg"
    ],
    "description": "全铜客厅吊灯北欧魔豆玻璃餐厅卧室灯led全光谱简约分子家装灯饰，朋友数据库精选商品。",
    "features": [
      "朋友数据库导入",
      "真实商品图",
      "标准款配置"
    ],
    "skus": [
      {
        "id": "spu-f03-sku-1",
        "spuId": "spu-f03",
        "label": "标准款 · 3000K · 基础材质",
        "spec": {
          "power": "12W",
          "colorTemp": "3000K",
          "size": "标准",
          "material": "金属"
        }
      }
    ],
    "status": "on_sale",
    "reviewNote": "朋友数据库导入，准予上架。",
    "createdAt": "2026-12-09T12:00:00.000Z",
    "updatedAt": "2026-12-09T12:00:00.000Z",
    "sales": 36,
    "initialPrice": 699
  },
  {
    "id": "spu-f04",
    "merchantId": "m-f1",
    "title": "中古风餐厅吧台羊皮纸摇臂吊灯法式包豪斯复古可移位书房阅读灯",
    "subtitle": "朋友精选 · 吊灯",
    "brand": "吊灯馆",
    "categoryId": "pendant",
    "space": "餐厅",
    "style": "现代简约",
    "images": [
      "/assets/friend-products/SPU004_main.jpg"
    ],
    "description": "中古风餐厅吧台羊皮纸摇臂吊灯法式包豪斯复古可移位书房阅读灯，朋友数据库精选商品。",
    "features": [
      "朋友数据库导入",
      "真实商品图",
      "标准款配置"
    ],
    "skus": [
      {
        "id": "spu-f04-sku-1",
        "spuId": "spu-f04",
        "label": "标准款 · 3000K · 基础材质",
        "spec": {
          "power": "12W",
          "colorTemp": "3000K",
          "size": "标准",
          "material": "金属"
        }
      }
    ],
    "status": "on_sale",
    "reviewNote": "朋友数据库导入，准予上架。",
    "createdAt": "2026-12-09T12:00:00.000Z",
    "updatedAt": "2026-12-09T12:00:00.000Z",
    "sales": 39,
    "initialPrice": 699
  },
  {
    "id": "spu-f05",
    "merchantId": "m-f1",
    "title": "兔子床头吊灯奶油风月球吊灯餐厅儿童房简约温馨创意动物小熊吊灯",
    "subtitle": "朋友精选 · 吊灯",
    "brand": "吊灯馆",
    "categoryId": "pendant",
    "space": "餐厅",
    "style": "现代简约",
    "images": [
      "/assets/friend-products/SPU005_main.jpg"
    ],
    "description": "兔子床头吊灯奶油风月球吊灯餐厅儿童房简约温馨创意动物小熊吊灯，朋友数据库精选商品。",
    "features": [
      "朋友数据库导入",
      "真实商品图",
      "标准款配置"
    ],
    "skus": [
      {
        "id": "spu-f05-sku-1",
        "spuId": "spu-f05",
        "label": "标准款 · 3000K · 基础材质",
        "spec": {
          "power": "12W",
          "colorTemp": "3000K",
          "size": "标准",
          "material": "金属"
        }
      }
    ],
    "status": "on_sale",
    "reviewNote": "朋友数据库导入，准予上架。",
    "createdAt": "2026-12-09T12:00:00.000Z",
    "updatedAt": "2026-12-09T12:00:00.000Z",
    "sales": 12,
    "initialPrice": 699
  },
  {
    "id": "spu-f06",
    "merchantId": "m-f3",
    "title": "中式古典氛围灯民宿卧室床头调光小台灯复古禅意台灯竹编装饰台灯",
    "subtitle": "朋友精选 · 台灯",
    "brand": "氛围灯馆",
    "categoryId": "table",
    "space": "卧室",
    "style": "中古",
    "images": [
      "/assets/friend-products/SPU006_main.jpg"
    ],
    "description": "中式古典氛围灯民宿卧室床头调光小台灯复古禅意台灯竹编装饰台灯，朋友数据库精选商品。",
    "features": [
      "朋友数据库导入",
      "真实商品图",
      "标准款配置"
    ],
    "skus": [
      {
        "id": "spu-f06-sku-1",
        "spuId": "spu-f06",
        "label": "标准款 · 3000K · 基础材质",
        "spec": {
          "power": "12W",
          "colorTemp": "3000K",
          "size": "标准",
          "material": "金属"
        }
      }
    ],
    "status": "on_sale",
    "reviewNote": "朋友数据库导入，准予上架。",
    "createdAt": "2026-12-09T12:00:00.000Z",
    "updatedAt": "2026-12-09T12:00:00.000Z",
    "sales": 15,
    "initialPrice": 299
  },
  {
    "id": "spu-f07",
    "merchantId": "m-f3",
    "title": "新款胡桃木锥形台灯百褶复古卧室床头灯仿木纹ins装饰氛围小夜灯",
    "subtitle": "朋友精选 · 台灯",
    "brand": "氛围灯馆",
    "categoryId": "table",
    "space": "卧室",
    "style": "中古",
    "images": [
      "/assets/friend-products/SPU007_main.jpg"
    ],
    "description": "新款胡桃木锥形台灯百褶复古卧室床头灯仿木纹ins装饰氛围小夜灯，朋友数据库精选商品。",
    "features": [
      "朋友数据库导入",
      "真实商品图",
      "标准款配置"
    ],
    "skus": [
      {
        "id": "spu-f07-sku-1",
        "spuId": "spu-f07",
        "label": "标准款 · 3000K · 基础材质",
        "spec": {
          "power": "12W",
          "colorTemp": "3000K",
          "size": "标准",
          "material": "金属"
        }
      }
    ],
    "status": "on_sale",
    "reviewNote": "朋友数据库导入，准予上架。",
    "createdAt": "2026-12-09T12:00:00.000Z",
    "updatedAt": "2026-12-09T12:00:00.000Z",
    "sales": 18,
    "initialPrice": 299
  },
  {
    "id": "spu-f08",
    "merchantId": "m-f1",
    "title": "现代简约云朵吊灯",
    "subtitle": "朋友精选 · 吊灯",
    "brand": "吊灯馆",
    "categoryId": "pendant",
    "space": "餐厅",
    "style": "现代简约",
    "images": [
      "/assets/friend-products/SPU008_main.jpg"
    ],
    "description": "现代简约云朵吊灯，朋友数据库精选商品。",
    "features": [
      "朋友数据库导入",
      "真实商品图",
      "标准款配置"
    ],
    "skus": [
      {
        "id": "spu-f08-sku-1",
        "spuId": "spu-f08",
        "label": "标准款 · 3000K · 基础材质",
        "spec": {
          "power": "12W",
          "colorTemp": "3000K",
          "size": "标准",
          "material": "金属"
        }
      }
    ],
    "status": "on_sale",
    "reviewNote": "朋友数据库导入，准予上架。",
    "createdAt": "2026-12-09T12:00:00.000Z",
    "updatedAt": "2026-12-09T12:00:00.000Z",
    "sales": 30,
    "initialPrice": 699
  },
  {
    "id": "spu-f09",
    "merchantId": "m-f2",
    "title": "双头玻璃壁灯",
    "subtitle": "朋友精选 · 壁灯",
    "brand": "壁灯馆",
    "categoryId": "wall",
    "space": "卧室",
    "style": "日式",
    "images": [
      "/assets/friend-products/SPU009_main.jpg"
    ],
    "description": "双头玻璃壁灯，朋友数据库精选商品。",
    "features": [
      "朋友数据库导入",
      "真实商品图",
      "标准款配置"
    ],
    "skus": [
      {
        "id": "spu-f09-sku-1",
        "spuId": "spu-f09",
        "label": "标准款 · 3000K · 基础材质",
        "spec": {
          "power": "12W",
          "colorTemp": "3000K",
          "size": "标准",
          "material": "金属"
        }
      }
    ],
    "status": "on_sale",
    "reviewNote": "朋友数据库导入，准予上架。",
    "createdAt": "2026-12-09T12:00:00.000Z",
    "updatedAt": "2026-12-09T12:00:00.000Z",
    "sales": 33,
    "initialPrice": 399
  },
  {
    "id": "spu-f10",
    "merchantId": "m-f2",
    "title": "天然黄洞石壁灯",
    "subtitle": "朋友精选 · 壁灯",
    "brand": "壁灯馆",
    "categoryId": "wall",
    "space": "卧室",
    "style": "日式",
    "images": [
      "/assets/friend-products/SPU010_main.jpg"
    ],
    "description": "天然黄洞石壁灯，朋友数据库精选商品。",
    "features": [
      "朋友数据库导入",
      "真实商品图",
      "标准款配置"
    ],
    "skus": [
      {
        "id": "spu-f10-sku-1",
        "spuId": "spu-f10",
        "label": "标准款 · 3000K · 基础材质",
        "spec": {
          "power": "12W",
          "colorTemp": "3000K",
          "size": "标准",
          "material": "金属"
        }
      }
    ],
    "status": "on_sale",
    "reviewNote": "朋友数据库导入，准予上架。",
    "createdAt": "2026-12-09T12:00:00.000Z",
    "updatedAt": "2026-12-09T12:00:00.000Z",
    "sales": 36,
    "initialPrice": 399
  },
  {
    "id": "spu-f11",
    "merchantId": "m-f3",
    "title": "黑色明装可调射灯",
    "subtitle": "朋友精选 · 筒射灯",
    "brand": "氛围灯馆",
    "categoryId": "spot",
    "space": "客厅",
    "style": "工业",
    "images": [
      "/assets/friend-products/SPU011_main.jpg"
    ],
    "description": "黑色明装可调射灯，朋友数据库精选商品。",
    "features": [
      "朋友数据库导入",
      "真实商品图",
      "标准款配置"
    ],
    "skus": [
      {
        "id": "spu-f11-sku-1",
        "spuId": "spu-f11",
        "label": "标准款 · 3000K · 基础材质",
        "spec": {
          "power": "12W",
          "colorTemp": "3000K",
          "size": "标准",
          "material": "金属"
        }
      }
    ],
    "status": "on_sale",
    "reviewNote": "朋友数据库导入，准予上架。",
    "createdAt": "2026-12-09T12:00:00.000Z",
    "updatedAt": "2026-12-09T12:00:00.000Z",
    "sales": 39,
    "initialPrice": 199
  },
  {
    "id": "spu-f12",
    "merchantId": "m-f3",
    "title": "米白明装筒灯",
    "subtitle": "朋友精选 · 筒射灯",
    "brand": "氛围灯馆",
    "categoryId": "spot",
    "space": "客厅",
    "style": "工业",
    "images": [
      "/assets/friend-products/SPU012_main.jpg"
    ],
    "description": "米白明装筒灯，朋友数据库精选商品。",
    "features": [
      "朋友数据库导入",
      "真实商品图",
      "标准款配置"
    ],
    "skus": [
      {
        "id": "spu-f12-sku-1",
        "spuId": "spu-f12",
        "label": "标准款 · 3000K · 基础材质",
        "spec": {
          "power": "12W",
          "colorTemp": "3000K",
          "size": "标准",
          "material": "金属"
        }
      }
    ],
    "status": "on_sale",
    "reviewNote": "朋友数据库导入，准予上架。",
    "createdAt": "2026-12-09T12:00:00.000Z",
    "updatedAt": "2026-12-09T12:00:00.000Z",
    "sales": 12,
    "initialPrice": 199
  },
  {
    "id": "spu-f13",
    "merchantId": "m-f3",
    "title": "双头嵌入式射灯",
    "subtitle": "朋友精选 · 筒射灯",
    "brand": "氛围灯馆",
    "categoryId": "spot",
    "space": "客厅",
    "style": "工业",
    "images": [
      "/assets/friend-products/SPU013_main.jpg"
    ],
    "description": "双头嵌入式射灯，朋友数据库精选商品。",
    "features": [
      "朋友数据库导入",
      "真实商品图",
      "标准款配置"
    ],
    "skus": [
      {
        "id": "spu-f13-sku-1",
        "spuId": "spu-f13",
        "label": "标准款 · 3000K · 基础材质",
        "spec": {
          "power": "12W",
          "colorTemp": "3000K",
          "size": "标准",
          "material": "金属"
        }
      }
    ],
    "status": "on_sale",
    "reviewNote": "朋友数据库导入，准予上架。",
    "createdAt": "2026-12-09T12:00:00.000Z",
    "updatedAt": "2026-12-09T12:00:00.000Z",
    "sales": 15,
    "initialPrice": 199
  },
  {
    "id": "spu-f14",
    "merchantId": "m-f1",
    "title": "奶油风花瓣吊灯",
    "subtitle": "朋友精选 · 吊灯",
    "brand": "吊灯馆",
    "categoryId": "pendant",
    "space": "餐厅",
    "style": "现代简约",
    "images": [
      "/assets/friend-products/SPU014_main.jpg"
    ],
    "description": "奶油风花瓣吊灯，朋友数据库精选商品。",
    "features": [
      "朋友数据库导入",
      "真实商品图",
      "标准款配置"
    ],
    "skus": [
      {
        "id": "spu-f14-sku-1",
        "spuId": "spu-f14",
        "label": "标准款 · 3000K · 基础材质",
        "spec": {
          "power": "12W",
          "colorTemp": "3000K",
          "size": "标准",
          "material": "金属"
        }
      }
    ],
    "status": "on_sale",
    "reviewNote": "朋友数据库导入，准予上架。",
    "createdAt": "2026-12-09T12:00:00.000Z",
    "updatedAt": "2026-12-09T12:00:00.000Z",
    "sales": 18,
    "initialPrice": 699
  },
  {
    "id": "spu-f15",
    "merchantId": "m-f1",
    "title": "黑色编织吊灯",
    "subtitle": "朋友精选 · 吊灯",
    "brand": "吊灯馆",
    "categoryId": "pendant",
    "space": "餐厅",
    "style": "现代简约",
    "images": [
      "/assets/friend-products/SPU015_main.jpg"
    ],
    "description": "黑色编织吊灯，朋友数据库精选商品。",
    "features": [
      "朋友数据库导入",
      "真实商品图",
      "标准款配置"
    ],
    "skus": [
      {
        "id": "spu-f15-sku-1",
        "spuId": "spu-f15",
        "label": "标准款 · 3000K · 基础材质",
        "spec": {
          "power": "12W",
          "colorTemp": "3000K",
          "size": "标准",
          "material": "金属"
        }
      }
    ],
    "status": "on_sale",
    "reviewNote": "朋友数据库导入，准予上架。",
    "createdAt": "2026-12-09T12:00:00.000Z",
    "updatedAt": "2026-12-09T12:00:00.000Z",
    "sales": 30,
    "initialPrice": 699
  },
  {
    "id": "spu-f16",
    "merchantId": "m-f1",
    "title": "金色烟花吊灯",
    "subtitle": "朋友精选 · 吊灯",
    "brand": "吊灯馆",
    "categoryId": "pendant",
    "space": "餐厅",
    "style": "现代简约",
    "images": [
      "/assets/friend-products/SPU016_main.jpg"
    ],
    "description": "金色烟花吊灯，朋友数据库精选商品。",
    "features": [
      "朋友数据库导入",
      "真实商品图",
      "标准款配置"
    ],
    "skus": [
      {
        "id": "spu-f16-sku-1",
        "spuId": "spu-f16",
        "label": "标准款 · 3000K · 基础材质",
        "spec": {
          "power": "12W",
          "colorTemp": "3000K",
          "size": "标准",
          "material": "金属"
        }
      }
    ],
    "status": "on_sale",
    "reviewNote": "朋友数据库导入，准予上架。",
    "createdAt": "2026-12-09T12:00:00.000Z",
    "updatedAt": "2026-12-09T12:00:00.000Z",
    "sales": 33,
    "initialPrice": 699
  },
  {
    "id": "spu-f17",
    "merchantId": "m-f3",
    "title": "水晶落地灯",
    "subtitle": "朋友精选 · 落地灯",
    "brand": "氛围灯馆",
    "categoryId": "floor",
    "space": "客厅",
    "style": "现代简约",
    "images": [
      "/assets/friend-products/SPU017_main.jpg"
    ],
    "description": "水晶落地灯，朋友数据库精选商品。",
    "features": [
      "朋友数据库导入",
      "真实商品图",
      "标准款配置"
    ],
    "skus": [
      {
        "id": "spu-f17-sku-1",
        "spuId": "spu-f17",
        "label": "标准款 · 3000K · 基础材质",
        "spec": {
          "power": "12W",
          "colorTemp": "3000K",
          "size": "标准",
          "material": "金属"
        }
      }
    ],
    "status": "on_sale",
    "reviewNote": "朋友数据库导入，准予上架。",
    "createdAt": "2026-12-09T12:00:00.000Z",
    "updatedAt": "2026-12-09T12:00:00.000Z",
    "sales": 36,
    "initialPrice": 899
  },
  {
    "id": "spu-f18",
    "merchantId": "m-f2",
    "title": "月牙造型壁灯",
    "subtitle": "朋友精选 · 壁灯",
    "brand": "壁灯馆",
    "categoryId": "wall",
    "space": "卧室",
    "style": "日式",
    "images": [
      "/assets/friend-products/SPU018_main.jpg"
    ],
    "description": "月牙造型壁灯，朋友数据库精选商品。",
    "features": [
      "朋友数据库导入",
      "真实商品图",
      "标准款配置"
    ],
    "skus": [
      {
        "id": "spu-f18-sku-1",
        "spuId": "spu-f18",
        "label": "标准款 · 3000K · 基础材质",
        "spec": {
          "power": "12W",
          "colorTemp": "3000K",
          "size": "标准",
          "material": "金属"
        }
      }
    ],
    "status": "on_sale",
    "reviewNote": "朋友数据库导入，准予上架。",
    "createdAt": "2026-12-09T12:00:00.000Z",
    "updatedAt": "2026-12-09T12:00:00.000Z",
    "sales": 39,
    "initialPrice": 399
  },
  {
    "id": "spu-f19",
    "merchantId": "m-f2",
    "title": "粉色双头壁灯",
    "subtitle": "朋友精选 · 壁灯",
    "brand": "壁灯馆",
    "categoryId": "wall",
    "space": "卧室",
    "style": "日式",
    "images": [
      "/assets/friend-products/SPU019_main.jpg"
    ],
    "description": "粉色双头壁灯，朋友数据库精选商品。",
    "features": [
      "朋友数据库导入",
      "真实商品图",
      "标准款配置"
    ],
    "skus": [
      {
        "id": "spu-f19-sku-1",
        "spuId": "spu-f19",
        "label": "标准款 · 3000K · 基础材质",
        "spec": {
          "power": "12W",
          "colorTemp": "3000K",
          "size": "标准",
          "material": "金属"
        }
      }
    ],
    "status": "on_sale",
    "reviewNote": "朋友数据库导入，准予上架。",
    "createdAt": "2026-12-09T12:00:00.000Z",
    "updatedAt": "2026-12-09T12:00:00.000Z",
    "sales": 12,
    "initialPrice": 399
  },
  {
    "id": "spu-f20",
    "merchantId": "m-f2",
    "title": "现代简约黑色壁灯",
    "subtitle": "朋友精选 · 壁灯",
    "brand": "壁灯馆",
    "categoryId": "wall",
    "space": "卧室",
    "style": "日式",
    "images": [
      "/assets/friend-products/SPU020_main.jpg"
    ],
    "description": "现代简约黑色壁灯，朋友数据库精选商品。",
    "features": [
      "朋友数据库导入",
      "真实商品图",
      "标准款配置"
    ],
    "skus": [
      {
        "id": "spu-f20-sku-1",
        "spuId": "spu-f20",
        "label": "标准款 · 3000K · 基础材质",
        "spec": {
          "power": "12W",
          "colorTemp": "3000K",
          "size": "标准",
          "material": "金属"
        }
      }
    ],
    "status": "on_sale",
    "reviewNote": "朋友数据库导入，准予上架。",
    "createdAt": "2026-12-09T12:00:00.000Z",
    "updatedAt": "2026-12-09T12:00:00.000Z",
    "sales": 15,
    "initialPrice": 399
  }
] as Spu[]
export const friendOffers = [
  {
    "id": "offer-spu-f01-1-1",
    "spuId": "spu-f01",
    "skuId": "spu-f01-sku-1",
    "merchantId": "m-f1",
    "price": 664,
    "stock": 20,
    "validFrom": "2026-12-09",
    "validTo": "2027-12-31",
    "status": "active",
    "reviewNote": null,
    "submittedAt": "2026-12-09T12:00:00.000Z",
    "reviewedAt": "2026-12-09T12:00:00.000Z"
  },
  {
    "id": "offer-spu-f02-1-1",
    "spuId": "spu-f02",
    "skuId": "spu-f02-sku-1",
    "merchantId": "m-f1",
    "price": 664,
    "stock": 23,
    "validFrom": "2026-12-09",
    "validTo": "2027-12-31",
    "status": "active",
    "reviewNote": null,
    "submittedAt": "2026-12-09T12:00:00.000Z",
    "reviewedAt": "2026-12-09T12:00:00.000Z"
  },
  {
    "id": "offer-spu-f03-1-1",
    "spuId": "spu-f03",
    "skuId": "spu-f03-sku-1",
    "merchantId": "m-f1",
    "price": 664,
    "stock": 26,
    "validFrom": "2026-12-09",
    "validTo": "2027-12-31",
    "status": "active",
    "reviewNote": null,
    "submittedAt": "2026-12-09T12:00:00.000Z",
    "reviewedAt": "2026-12-09T12:00:00.000Z"
  },
  {
    "id": "offer-spu-f04-1-1",
    "spuId": "spu-f04",
    "skuId": "spu-f04-sku-1",
    "merchantId": "m-f1",
    "price": 664,
    "stock": 29,
    "validFrom": "2026-12-09",
    "validTo": "2027-12-31",
    "status": "active",
    "reviewNote": null,
    "submittedAt": "2026-12-09T12:00:00.000Z",
    "reviewedAt": "2026-12-09T12:00:00.000Z"
  },
  {
    "id": "offer-spu-f05-1-1",
    "spuId": "spu-f05",
    "skuId": "spu-f05-sku-1",
    "merchantId": "m-f1",
    "price": 664,
    "stock": 32,
    "validFrom": "2026-12-09",
    "validTo": "2027-12-31",
    "status": "active",
    "reviewNote": null,
    "submittedAt": "2026-12-09T12:00:00.000Z",
    "reviewedAt": "2026-12-09T12:00:00.000Z"
  },
  {
    "id": "offer-spu-f06-1-1",
    "spuId": "spu-f06",
    "skuId": "spu-f06-sku-1",
    "merchantId": "m-f3",
    "price": 284,
    "stock": 35,
    "validFrom": "2026-12-09",
    "validTo": "2027-12-31",
    "status": "active",
    "reviewNote": null,
    "submittedAt": "2026-12-09T12:00:00.000Z",
    "reviewedAt": "2026-12-09T12:00:00.000Z"
  },
  {
    "id": "offer-spu-f07-1-1",
    "spuId": "spu-f07",
    "skuId": "spu-f07-sku-1",
    "merchantId": "m-f3",
    "price": 284,
    "stock": 38,
    "validFrom": "2026-12-09",
    "validTo": "2027-12-31",
    "status": "active",
    "reviewNote": null,
    "submittedAt": "2026-12-09T12:00:00.000Z",
    "reviewedAt": "2026-12-09T12:00:00.000Z"
  },
  {
    "id": "offer-spu-f08-1-1",
    "spuId": "spu-f08",
    "skuId": "spu-f08-sku-1",
    "merchantId": "m-f1",
    "price": 664,
    "stock": 20,
    "validFrom": "2026-12-09",
    "validTo": "2027-12-31",
    "status": "active",
    "reviewNote": null,
    "submittedAt": "2026-12-09T12:00:00.000Z",
    "reviewedAt": "2026-12-09T12:00:00.000Z"
  },
  {
    "id": "offer-spu-f09-1-1",
    "spuId": "spu-f09",
    "skuId": "spu-f09-sku-1",
    "merchantId": "m-f2",
    "price": 379,
    "stock": 23,
    "validFrom": "2026-12-09",
    "validTo": "2027-12-31",
    "status": "active",
    "reviewNote": null,
    "submittedAt": "2026-12-09T12:00:00.000Z",
    "reviewedAt": "2026-12-09T12:00:00.000Z"
  },
  {
    "id": "offer-spu-f10-1-1",
    "spuId": "spu-f10",
    "skuId": "spu-f10-sku-1",
    "merchantId": "m-f2",
    "price": 379,
    "stock": 26,
    "validFrom": "2026-12-09",
    "validTo": "2027-12-31",
    "status": "active",
    "reviewNote": null,
    "submittedAt": "2026-12-09T12:00:00.000Z",
    "reviewedAt": "2026-12-09T12:00:00.000Z"
  },
  {
    "id": "offer-spu-f11-1-1",
    "spuId": "spu-f11",
    "skuId": "spu-f11-sku-1",
    "merchantId": "m-f3",
    "price": 189,
    "stock": 29,
    "validFrom": "2026-12-09",
    "validTo": "2027-12-31",
    "status": "active",
    "reviewNote": null,
    "submittedAt": "2026-12-09T12:00:00.000Z",
    "reviewedAt": "2026-12-09T12:00:00.000Z"
  },
  {
    "id": "offer-spu-f12-1-1",
    "spuId": "spu-f12",
    "skuId": "spu-f12-sku-1",
    "merchantId": "m-f3",
    "price": 189,
    "stock": 32,
    "validFrom": "2026-12-09",
    "validTo": "2027-12-31",
    "status": "active",
    "reviewNote": null,
    "submittedAt": "2026-12-09T12:00:00.000Z",
    "reviewedAt": "2026-12-09T12:00:00.000Z"
  },
  {
    "id": "offer-spu-f13-1-1",
    "spuId": "spu-f13",
    "skuId": "spu-f13-sku-1",
    "merchantId": "m-f3",
    "price": 189,
    "stock": 35,
    "validFrom": "2026-12-09",
    "validTo": "2027-12-31",
    "status": "active",
    "reviewNote": null,
    "submittedAt": "2026-12-09T12:00:00.000Z",
    "reviewedAt": "2026-12-09T12:00:00.000Z"
  },
  {
    "id": "offer-spu-f14-1-1",
    "spuId": "spu-f14",
    "skuId": "spu-f14-sku-1",
    "merchantId": "m-f1",
    "price": 664,
    "stock": 38,
    "validFrom": "2026-12-09",
    "validTo": "2027-12-31",
    "status": "active",
    "reviewNote": null,
    "submittedAt": "2026-12-09T12:00:00.000Z",
    "reviewedAt": "2026-12-09T12:00:00.000Z"
  },
  {
    "id": "offer-spu-f15-1-1",
    "spuId": "spu-f15",
    "skuId": "spu-f15-sku-1",
    "merchantId": "m-f1",
    "price": 664,
    "stock": 20,
    "validFrom": "2026-12-09",
    "validTo": "2027-12-31",
    "status": "active",
    "reviewNote": null,
    "submittedAt": "2026-12-09T12:00:00.000Z",
    "reviewedAt": "2026-12-09T12:00:00.000Z"
  },
  {
    "id": "offer-spu-f16-1-1",
    "spuId": "spu-f16",
    "skuId": "spu-f16-sku-1",
    "merchantId": "m-f1",
    "price": 664,
    "stock": 23,
    "validFrom": "2026-12-09",
    "validTo": "2027-12-31",
    "status": "active",
    "reviewNote": null,
    "submittedAt": "2026-12-09T12:00:00.000Z",
    "reviewedAt": "2026-12-09T12:00:00.000Z"
  },
  {
    "id": "offer-spu-f17-1-1",
    "spuId": "spu-f17",
    "skuId": "spu-f17-sku-1",
    "merchantId": "m-f3",
    "price": 854,
    "stock": 26,
    "validFrom": "2026-12-09",
    "validTo": "2027-12-31",
    "status": "active",
    "reviewNote": null,
    "submittedAt": "2026-12-09T12:00:00.000Z",
    "reviewedAt": "2026-12-09T12:00:00.000Z"
  },
  {
    "id": "offer-spu-f18-1-1",
    "spuId": "spu-f18",
    "skuId": "spu-f18-sku-1",
    "merchantId": "m-f2",
    "price": 379,
    "stock": 29,
    "validFrom": "2026-12-09",
    "validTo": "2027-12-31",
    "status": "active",
    "reviewNote": null,
    "submittedAt": "2026-12-09T12:00:00.000Z",
    "reviewedAt": "2026-12-09T12:00:00.000Z"
  },
  {
    "id": "offer-spu-f19-1-1",
    "spuId": "spu-f19",
    "skuId": "spu-f19-sku-1",
    "merchantId": "m-f2",
    "price": 379,
    "stock": 32,
    "validFrom": "2026-12-09",
    "validTo": "2027-12-31",
    "status": "active",
    "reviewNote": null,
    "submittedAt": "2026-12-09T12:00:00.000Z",
    "reviewedAt": "2026-12-09T12:00:00.000Z"
  },
  {
    "id": "offer-spu-f20-1-1",
    "spuId": "spu-f20",
    "skuId": "spu-f20-sku-1",
    "merchantId": "m-f2",
    "price": 379,
    "stock": 35,
    "validFrom": "2026-12-09",
    "validTo": "2027-12-31",
    "status": "active",
    "reviewNote": null,
    "submittedAt": "2026-12-09T12:00:00.000Z",
    "reviewedAt": "2026-12-09T12:00:00.000Z"
  }
] as Offer[]
