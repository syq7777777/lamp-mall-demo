const TITLES = {
  '极简锥形吊灯 · 哑光黑': 'Minimal cone pendant · Matte black',
  '玻璃球吊灯 · 三头错落': 'Glass globe pendant · Three-drop',
  '线性餐厅吊灯 · 黄铜': 'Linear dining pendant · Brass',
  '环形吊灯 · 悬浮光圈': 'Ring pendant · Floating halo',
  '弧形落地灯 · 悬臂阅读灯': 'Arc floor lamp · Cantilever reading light',
  '布艺落地灯 · 米白鼓形': 'Fabric floor lamp · Ivory drum',
  '蘑菇台灯 · 奶油黄': 'Mushroom table lamp · Cream',
  '双头壁灯 · 阅读壁灯': 'Twin wall light · Reading light',
  '轨道射灯 · 三头套装': 'Track spotlight · Three-head set',
  '超薄吸顶灯 · 三色调光': 'Ultra-slim ceiling light · Tunable white',
  '氛围灯带 · 5m 可裁剪': 'Ambient light strip · 5m cuttable',
  '庭院柱灯 · 户外防水': 'Garden bollard · Outdoor waterproof',
  '藤编吊灯 · 手工编织': 'Rattan pendant · Handwoven',
  '黄铜壁灯 · 单头': 'Brass wall light · Single head',
  '书房台灯 · 长臂读写': 'Study desk lamp · Long-arm reading',
}

const SUBTITLES = {
  'Ø40 / Ø50 口径可选，铝旋压成型灯罩': 'Ø40 / Ø50 shades, spun aluminium',
  '手工吹制玻璃，三种球径组合': 'Hand-blown glass in three globe sizes',
  '一字型长灯，桌面均匀布光': 'One-metre bar, even light across the table',
  'Ø80 大环，客厅挑高适用': 'Ø80 ring for double-height living rooms',
  '大理石底座，长臂伸至沙发上方': 'Marble base, arm reaches over the sofa',
  '柔光布罩，卧室床边不刺眼': 'Soft linen shade, gentle beside the bed',
  '床头与书桌的小体积主光': 'Compact main light for bedside or desk',
  '床头两侧可独立开合': 'Independently switchable bedside heads',
  '重点照明，洗墙与打画': 'Accent lighting for walls and artwork',
  '卧室主灯，厚 2.8cm': 'Bedroom main light, only 2.8cm deep',
  '柜下与床头背景的间接光': 'Indirect light under cabinets and behind beds',
  '入户小径两侧的引导光': 'Guide light along the entrance path',
  '客厅与民宿场景的季节款': 'Seasonal piece for living rooms and guesthouses',
  '玄关与走廊的洗墙灯': 'Wall washer for entry and hallway',
  '已批准，等待上架': 'Approved, waiting to be listed',
}

const DESCRIPTIONS = {
  '极简锥形吊灯 · 哑光黑': 'One-piece spun aluminium shade with a matte white interior; light is softened by secondary reflection. Ideal over 1.4–1.8m dining tables or islands. Cable adjustable from 30–150cm.',
  '玻璃球吊灯 · 三头错落': 'Hand-blown opal glass globes with subtle bubbles. Three independently adjustable drops suit 2–3m ceilings. Warm 2700K light.',
  '线性餐厅吊灯 · 黄铜': '1.2m linear body with three evenly spaced glass globes, made for long dining tables. Anti-fingerprint brass plating; wipe with a dry cloth.',
  '环形吊灯 · 悬浮光圈': 'A single bent aluminium ring with side-emitting light, clean from every angle. Suits double-height living rooms and stairwells.',
  '弧形落地灯 · 悬臂阅读灯': '2.1m arm reaches the centre of a sofa; head rotates 360°. A 20kg natural marble base keeps the centre of gravity steady.',
  '布艺落地灯 · 米白鼓形': 'Linen-blend shade diffuses warm light through the weave. Matte ivory steel stem pairs with light bedding.',
  '蘑菇台灯 · 奶油黄': 'One-piece moulded shade spreads light evenly from the base. Three-stage touch dimming; the lowest level suits night trips.',
  '双头壁灯 · 阅读壁灯': 'Two rotating heads let you read on one side without disturbing the other. Concealed back box keeps wiring out of sight.',
  '轨道射灯 · 三头套装': '1m track with three adjustable spots. The 24° narrow beam is ideal for artwork and cabinets; built-in driver saves ceiling space.',
  '超薄吸顶灯 · 三色调光': 'Slim body sits flush to the ceiling without lowering the room. Remote switches between 3000K/4000K/5700K.',
  '氛围灯带 · 5m 可裁剪': '5m self-adhesive strip cuttable to cabinet length. 2700K warm light, Ra90, for under-cabinet and bedside indirect lighting.',
  '庭院柱灯 · 户外防水': 'Die-cast aluminium body with IP65 waterproofing for entrance paths. Frosted glass top keeps the light glare-free.',
  '藤编吊灯 · 手工编织': 'Handwoven rattan shade lets light through the gaps, casting fine shadows.',
  '黄铜壁灯 · 单头': 'Half-round brass shade throws light upward, leaving a soft arc on the wall.',
  '书房台灯 · 长臂读写': 'Twin-arm desk lamp with a freely positionable head, suited to drawing and reading.',
}

const BRANDS = {
  '灯语 LUMIERE': 'LUMIERE',
  '光年 LIGHTYEAR': 'LIGHTYEAR',
  '木野灯饰': 'WOODFIELD',
}

const FEATURES = {
  '铝旋压一体成型，无焊缝': 'One-piece spun aluminium, no seams',
  '内壁漫反射，防眩光 UGR<16': 'Diffuse inner reflector, UGR<16',
  '三芯编织吊线，长度可调': 'Braided three-core cable, adjustable length',
  '适配 E27 或集成 LED 模组': 'E27 or integrated LED module',
  '亚麻混纺灯罩，可拆洗': 'Linen-blend shade, removable and washable',
  '三档触控调光': 'Three-level touch dimming',
  '哑光喷涂灯杆': 'Matte powder-coated stem',
  '整灯高度 158cm': '158cm overall height',
  '1.2m 长灯体，覆盖 6–8 人餐桌': '1.2m body for 6–8 diners',
  '黄铜电镀，防指纹': 'Anti-fingerprint brass plating',
  '三只玻璃灯球可单独更换': 'Three glass globes, individually replaceable',
  '标配 1.5m 吊线': '1.5m cable included',
  '侧发光铝环，无频闪驱动': 'Side-lit aluminium ring, flicker-free driver',
  'Ø80 / Ø100 可选': 'Ø80 / Ø100 options',
  '钢索吊装，可调 1–3m': 'Steel cable suspension, 1–3m adjustable',
  '显色指数 Ra95': 'CRI Ra95',
  'Type-C 供电，可接充电宝': 'USB-C powered, power-bank compatible',
  '灯罩可拆洗': 'Removable washable shade',
  '底座防滑硅胶': 'Non-slip silicone base',
  '大理石配重底座': 'Marble counterweight base',
  '灯头 360° 可调': '360° adjustable head',
  '脚踏开关，线长 2.8m': 'Foot switch, 2.8m cord',
  '适配 E27 大螺口': 'E27 large screw base',
  '24° 窄光束，3 只可独立调角': '24° beam, three independently aimable heads',
  '内置驱动，无需外置电源': 'Built-in driver, no external power supply',
  'Ra90 高显色': 'CRI Ra90',
  '轨道可拼接延长': 'Track can be joined and extended',
  '双灯头独立开关': 'Independent switches for two heads',
  '灯头上下 90° 调节': '90° tilt adjustment',
  '暗装接线，线不外露': 'Concealed wiring',
  '阻燃 ABS 灯体': 'Flame-retardant ABS body',
  '厚度仅 2.8cm': 'Only 2.8cm deep',
  '三色调光 + 无极调亮度': 'Tunable white + stepless dimming',
  '防蚊虫密封设计': 'Insect-proof sealed design',
  'Ra85 显色': 'CRI Ra85',
  '实心黄铜，自然氧化': 'Solid brass, natural patina',
  '上照式洗墙': 'Upward wall wash',
  '暗装接线': 'Concealed wiring',
  '5m 长度，每 5cm 可裁剪': '5m length, cuttable every 5cm',
  '3M 背胶，自带卡扣': '3M adhesive with clips',
  '24V 安全电压': '24V safe voltage',
  '双臂关节可调': 'Twin adjustable arms',
  '无频闪驱动': 'Flicker-free driver',
  '手工藤编，个体略有差异': 'Handwoven rattan, slight variations',
  'E27 灯头，可换灯泡': 'E27 socket, replaceable bulb',
  '吊线 1.5m': '1.5m cable',
  'IP65 防水防尘': 'IP65 dust and water resistant',
  '压铸铝灯体，抗腐蚀喷涂': 'Die-cast aluminium, anti-corrosion coating',
  '埋地线长 1.2m': '1.2m ground cable',
  '附赠安装膨胀螺栓': 'Mounting anchors included',
}

function localizeSpu(spu, lang) {
  if (!spu || lang !== 'en') return spu
  return Object.assign({}, spu, {
    title: TITLES[spu.title] || spu.title,
    subtitle: SUBTITLES[spu.subtitle] || spu.subtitle,
    description: DESCRIPTIONS[spu.title] || spu.description,
    brand: BRANDS[spu.brand] || spu.brand,
    features: Array.isArray(spu.features) ? spu.features.map((f) => FEATURES[f] || f) : spu.features,
  })
}

function localizeTitle(title, lang) {
  if (!title || lang !== 'en') return title
  return TITLES[title] || title
}

function localizeBrand(brand, lang) {
  if (!brand || lang !== 'en') return brand
  return BRANDS[brand] || brand
}

const EN_TO_ZH = {
  pendant: '吊灯',
  chandelier: '吊灯',
  table: '台灯',
  desk: '台灯',
  floor: '落地灯',
  wall: '壁灯',
  ceiling: '吸顶灯',
  spot: '射灯',
  spotlight: '射灯',
  outdoor: '户外灯',
  garden: '户外灯',
  ambient: '氛围灯',
  strip: '灯带',
  rattan: '藤编',
  brass: '黄铜',
  glass: '玻璃',
  ring: '环形',
  cone: '锥形',
  mushroom: '蘑菇',
  fabric: '布艺',
  linear: '线性',
}

const MATERIALS = {
  '铝合金': 'Aluminium',
  '压铸铝': 'Die-cast aluminium',
  '玻璃 + 铜': 'Glass + brass',
  'ABS + 亚克力': 'ABS + acrylic',
  '亚克力': 'Acrylic',
  '实心黄铜': 'Solid brass',
  '黄铜': 'Brass',
  '布艺': 'Fabric',
  '藤编': 'Rattan',
  '钢': 'Steel',
  '木质': 'Wood',
  '陶瓷': 'Ceramic',
  '水泥': 'Concrete',
}

function localizeSkuLabel(label, lang) {
  if (!label || lang !== 'en') return label
  let out = label
  Object.keys(MATERIALS).forEach((key) => {
    out = out.split(key).join(MATERIALS[key])
  })
  return out
}

function localizeMaterial(material, lang) {
  if (!material || lang !== 'en') return material
  return MATERIALS[material] || material
}

function mapSearchKeyword(keyword, lang) {
  if (!keyword || lang !== 'en') return keyword
  const lower = keyword.toLowerCase()
  const keys = Object.keys(EN_TO_ZH).filter((key) => lower.includes(key))
  if (!keys.length) return keyword
  return keys.map((key) => EN_TO_ZH[key]).join(' ')
}

module.exports = { localizeSpu, localizeTitle, localizeBrand, localizeSkuLabel, localizeMaterial, mapSearchKeyword }
