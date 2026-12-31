const flowSteps = [
  { title: '图片上传', desc: '小程序压缩图片，提交到云端图搜任务；工作进程领取任务后调用图搜服务。' },
  { title: '特征提取', desc: 'Resize 518 → CenterCrop 518 → RGB 归一化，DINOv2 ViT-S/14 输出 384 维 L2 归一化特征。' },
  { title: '多视角检索', desc: '原图、80%/60%/45% 中心裁剪及位移裁剪分别提取特征，与 1,651 张图库特征计算余弦相似度并取最高分。' },
  { title: '商品聚合', desc: '同一商品的多张图按 0.7×最高分 + 0.3×第二高分聚合，按商品得分从高到低排序。' },
  { title: '命中与过滤', desc: '最高商品分低于 0.75 视为不够相似；默认取 Top-8，再按品类、在售状态、商家资质和有效报价过滤。' },
]

const stats = [
  { value: '384 维', label: 'DINOv2 图像特征' },
  { value: '1,651', label: '图库图片索引' },
  { value: '0.75', label: '相似度命中阈值' },
  { value: 'Top-8', label: '默认返回候选数' },
]

const cards = [
  { title: '预处理', lines: ['Resize 518', 'CenterCrop 518', 'RGB 通道归一化'] },
  { title: '相似度', lines: ['归一化特征点积', '等价余弦相似度', '多个查询视角取最大值'] },
  { title: '商品得分', lines: ['0.7 × Top-1 图片分', '+ 0.3 × Top-2 图片均分', '同商品多图合并'] },
  { title: '结果过滤', lines: ['商品状态 on_sale', '商家资质 approved', '有效报价、库存与有效期'] },
]

export const AdminAlgorithm = () => {
  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <h1>图搜算法</h1>
          <p>线上图搜的检索流程、当前启用配置和失败兜底逻辑。</p>
        </div>
        <span className="badge badge-green">当前启用 · DINOv2 ViT-S/14</span>
      </header>

      <div className="col" style={{ gap: 16 }}>
        <section className="panel">
          <div className="panel-title-row">
            <h2 className="panel-title">线上检索主流程</h2>
            <span className="badge badge-blue">实际运行</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginTop: 14 }}>
            {flowSteps.map((step, index) => (
              <div key={step.title} style={{ border: '1px solid #eadfcd', borderRadius: 12, background: '#fffbf4', padding: '14px 16px' }}>
                <span className="badge badge-amber" style={{ marginBottom: 8 }}>STEP {index + 1}</span>
                <strong style={{ display: 'block', fontSize: 15 }}>{step.title}</strong>
                <p className="tiny muted" style={{ margin: '6px 0 0', lineHeight: 1.75 }}>{step.desc}</p>
              </div>
            ))}
          </div>
          <p className="tiny muted" style={{ margin: '14px 0 0' }}>
            服务入口接收图片 multipart 请求，返回候选资产 ID、相似度、命中状态和模型版本；Node 工作进程负责领取任务和映射商城商品。
          </p>
        </section>

        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12 }}>
          {stats.map((item, index) => (
            <div key={item.label} className="panel" style={{ padding: '18px 20px', background: index === 3 ? '#26211a' : undefined, color: index === 3 ? '#fff5e5' : undefined }}>
              <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em' }}>{item.value}</div>
              <div className="tiny" style={{ marginTop: 4, opacity: 0.72 }}>{item.label}</div>
            </div>
          ))}
        </section>

        <section className="panel">
          <div className="panel-title-row">
            <h2 className="panel-title">打分规则</h2>
            <span className="badge badge-gray">DINOv2-S · 单模型</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12, marginTop: 14 }}>
            {cards.map((card) => (
              <div key={card.title} style={{ padding: '14px 16px', border: '1px solid #eee5d7', borderRadius: 12 }}>
                <strong style={{ display: 'block', marginBottom: 8 }}>{card.title}</strong>
                {card.lines.map((line) => <div key={line} className="tiny muted" style={{ lineHeight: 1.9 }}>{line}</div>)}
              </div>
            ))}
          </div>
        </section>

        <section className="panel" style={{ borderColor: '#d6e4ee', background: '#f7fbfe' }}>
          <div className="panel-title-row">
            <h2 className="panel-title">多模型融合方案</h2>
            <span className="badge badge-gray">已实现 · 当前关闭</span>
          </div>
          <p className="tiny muted" style={{ lineHeight: 1.85, margin: '10px 0 0' }}>
            代码中另实现了 EVA-CLIP ViT-g/14、DINOv2-B/14 与 RMBG-1.4 抠图特征的加权融合：先按品类生成不同视图与掩码特征，再对不同模型的相似度做 z-score 归一化并按品类权重融合。
            当前图像搜索服务配置 <code>ENSEMBLE_ENABLED=False</code>，线上走 DINOv2 ViT-S/14 单模型，不启用该融合打分。
          </p>
        </section>

        <section className="panel">
          <div className="panel-title-row">
            <h2 className="panel-title">远程失败后的本地兜底</h2>
            <span className="badge badge-amber">仅服务异常时触发</span>
          </div>
          <p className="tiny muted" style={{ lineHeight: 1.85, margin: '10px 0 0' }}>
            顾客端将图片缩放至 48×48，提取 RGB 三通道各 8 桶颜色直方图、4×4 灰度梯度纹理、6×6 灰度布局和全局亮度，再按
            <strong> 0.34×颜色余弦 + 0.28×纹理余弦 + 0.38×布局余弦 − 0.12×亮度差 </strong>
            打分，分数限制在 0.2～0.995，按分数取前 5 项。
          </p>
          <p className="tiny muted" style={{ lineHeight: 1.85, margin: '10px 0 0' }}>
            触发条件仅为图搜服务失败、超时或任务错误；图搜服务正常返回“无命中/空结果”时显示无匹配，不触发本地兜底。
            实验报告中的 ResNet18 是离线对照方法，未接入正式图搜。
          </p>
        </section>

        <section className="panel">
          <div className="panel-title-row">
            <h2 className="panel-title">离线评估记录</h2>
            <span className="badge badge-gray">来自项目交付文档</span>
          </div>
          <p className="tiny muted" style={{ lineHeight: 1.85, margin: '10px 0 0' }}>
            交付文档记录的融合配置离线评估：267 张买家秀查询，Recall@1 71.16%、Recall@5 88.01%、MRR@5 0.7822。
            这是历史离线评估口径，不等同于当前线上 DINOv2-S 单模型的实时准确率。
          </p>
        </section>
      </div>
    </div>
  )
}
