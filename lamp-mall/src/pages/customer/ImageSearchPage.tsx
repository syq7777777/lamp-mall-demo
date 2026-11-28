import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import * as api from '../../api'
import { compareFeatures, extractFromFile, extractFromUrl, type FeatureVector } from '../../lib/imageSearch'
import { Icon } from '../../components/Icon'
import { Empty, Note } from '../../components/ui'
import { errorMessage, useApp } from '../../state/AppContext'
import { money } from '../../lib/format'
import { sellableSkus } from '../../lib/catalog'
import { readDB } from '../../api/db'

interface Hit {
  spuId: string
  title: string
  image: string
  space: string
  style: string
  reason: string
  score: number
  minPrice: number
  skuCount: number
}

const samples = [
  { label: '锥形吊灯', url: '/img/pendant-cone.svg' },
  { label: '蘑菇台灯', url: '/img/table-mushroom.svg' },
  { label: '弧形落地灯', url: '/img/floor-arc.svg' },
]

export const ImageSearchPage = () => {
  const navigate = useNavigate()
  const { toast } = useApp()
  const inputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [stage, setStage] = useState<'idle' | 'reading' | 'searching' | 'done'>('idle')
  const [hits, setHits] = useState<Hit[]>([])
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const runSearch = async (feature: FeatureVector, previewUrl: string) => {
    setPreview(previewUrl)
    setError(null)
    setStage('searching')
    try {
      const { hits: candidates } = await api.getImageSearchCandidates()
      const db = readDB()
      const scored: Hit[] = []
      for (const candidate of candidates) {
        try {
          const feats = await extractFromUrl(candidate.spu.images[0])
          const result = compareFeatures(feature, feats)
          const skus = sellableSkus(candidate.spu, db)
          if (!skus.length) continue
          scored.push({
            spuId: candidate.spu.id,
            title: candidate.spu.title,
            image: candidate.spu.images[0],
            space: candidate.spu.space,
            style: candidate.spu.style,
            reason: result.reason,
            score: result.score,
            minPrice: Math.min(...skus.map((s) => s.minPrice)),
            skuCount: skus.length,
          })
        } catch {
          /* 单张商品图特征失败不影响其它候选 */
        }
      }
      const raw = scored.map((h) => h.score)
      const min = Math.min(...raw)
      const max = Math.max(...raw)
      // 同批候选内做相对归一化：分数用于排序对比，不代表绝对视觉一致度
      const display = scored.map((hit) => ({
        ...hit,
        score: max > min ? 0.45 + (0.55 * (hit.score - min)) / (max - min) : 0.6,
      }))
      display.sort((a, b) => b.score - a.score)
      setHits(display.slice(0, 5))
      setStage('done')
    } catch (err) {
      setError(errorMessage(err))
      setStage('idle')
    }
  }

  const handleFile = async (file: File) => {
    setStage('reading')
    setError(null)
    try {
      const { feature, preview: url } = await extractFromFile(file)
      await runSearch(feature, url)
    } catch (err) {
      setStage('idle')
      setPreview(null)
      setError(errorMessage(err))
      toast(errorMessage(err), 'error')
    }
  }

  const handleSample = async (url: string) => {
    setStage('searching')
    try {
      const feature = await extractFromUrl(url)
      await runSearch(feature, url)
    } catch (err) {
      setStage('idle')
      setError(errorMessage(err))
    }
  }

  const reset = () => {
    setPreview(null)
    setHits([])
    setStage('idle')
    setError(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className="page image-search-page">
      <header className="sub-head">
        <button className="icon-btn" onClick={() => navigate('/')} aria-label="返回首页">
          <Icon name="arrowLeft" size={22} />
        </button>
        <div>
          <h1>以图搜图</h1>
          <p>上传一张灯具参考图，按颜色与结构找相似的在售款</p>
        </div>
      </header>

      <section className="image-stage">
        {!preview ? (
          <div
            className={`upload-zone ${dragging ? 'dragging' : ''}`}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragging(false)
              const file = e.dataTransfer.files?.[0]
              if (file) void handleFile(file)
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
          >
            <span className="upload-icon">
              <Icon name="camera" size={26} />
            </span>
            <strong>上传或拖入参考图</strong>
            <span className="upload-hint">支持 JPG / PNG / WebP，单张不超过 8MB</span>
            <span className="upload-sub">图片只在本地浏览器内分析，不会上传到服务器</span>
          </div>
        ) : (
          <div className="image-preview-wrap">
            <div className="image-preview">
              <img src={preview} alt="待检索的参考图" />
              {stage === 'searching' ? <div className="scan-line" aria-hidden="true" /> : null}
              <button className="image-clear" onClick={reset} aria-label="重新选择图片">
                <Icon name="close" size={16} />
              </button>
            </div>
            <div className="image-status">
              {stage === 'searching' ? '正在抽取特征并召回…' : `已提取颜色与纹理特征`}
            </div>
          </div>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void handleFile(file)
          }}
        />

        {!preview ? (
          <div className="sample-row">
            <span className="muted tiny">没有图片？试试示例：</span>
            {samples.map((s) => (
              <button key={s.url} className="sample-chip" onClick={() => void handleSample(s.url)}>
                <img src={s.url} alt={s.label} />
                {s.label}
              </button>
            ))}
          </div>
        ) : null}
      </section>

      {!preview ? (
        <section className="page-section">
          <div className="search-steps">
            <div className="step">
              <span>01</span>
              <strong>输入校验</strong>
              <p>格式、大小与可解码性，不符合时直接给出原因。</p>
            </div>
            <div className="step">
              <span>02</span>
              <strong>特征提取</strong>
              <p>颜色分布（3×8 直方图）+ 4×4 网格结构纹理。</p>
            </div>
            <div className="step">
              <span>03</span>
              <strong>相似召回</strong>
              <p>与商品图特征做余弦相似度，取 Top 5。</p>
            </div>
            <div className="step">
              <span>04</span>
              <strong>业务过滤</strong>
              <p>只保留已上架、有有效报价、有库存的灯具。</p>
            </div>
          </div>
          <Note tone="gray" icon="info">
            检索在浏览器本地完成，是“颜色 + 纹理”的可解释基线，用于课程演示与效果对照；
            换真实视觉模型时，只需替换 <code>src/lib/imageSearch.ts</code> 的特征与相似度实现。
          </Note>

          <div className="metric-row">
            <div className="metric-card">
              <span className="metric-label">Recall@5</span>
              <strong>≥ 0.75</strong>
              <p>有标注相关灯具中，前 5 个结果召回的比例（固定测试集）</p>
            </div>
            <div className="metric-card">
              <span className="metric-label">Precision@5</span>
              <strong>≥ 0.60</strong>
              <p>前 5 个结果中相关灯具的平均比例</p>
            </div>
            <div className="metric-card">
              <span className="metric-label">在线 P95 耗时</span>
              <strong>≤ 2 s</strong>
              <p>固定软硬件与索引规模下，不含上传网络时间</p>
            </div>
          </div>
          <p className="tiny muted" style={{ marginTop: 10 }}>
            以上为需求报告中的建议验收目标；本演示未构建固定标注集与离线评测流程，仅验证交互与业务过滤。
          </p>
        </section>
      ) : null}

      {error ? (
        <div className="page-section">
          <Note tone="red" icon="alert">
            {error}
            <div className="row" style={{ marginTop: 8 }}>
              <button className="btn btn-ghost btn-sm" onClick={reset}>
                重新选图
              </button>
              <Link className="btn btn-ghost btn-sm" to="/search">
                改用文字搜索
              </Link>
            </div>
          </Note>
        </div>
      ) : null}

      {stage === 'done' ? (
        <>
          <section className="page-section">
            <div className="section-head">
              <h2>相似候选 Top {hits.length}</h2>
              <span className="section-note">只包含已上架且有有效报价的灯具</span>
            </div>
            {hits.length ? (
              <div className="hit-list">
                {hits.map((hit, index) => (
                  <Link key={hit.spuId} to={`/product/${hit.spuId}`} className="hit-card">
                    <div className="hit-rank">{index + 1}</div>
                    <img src={hit.image} alt={hit.title} className="hit-thumb" />
                    <div className="hit-body">
                      <h3>{hit.title}</h3>
                      <p className="hit-reason">{hit.reason}</p>
                      <div className="hit-foot">
                        <span className="hit-price">
                          <span className="price-symbol">¥</span>
                          <span className="price">{money(hit.minPrice)}</span>
                          <span className="tiny muted"> 起 · {hit.skuCount} 个在售规格</span>
                        </span>
                        <span className="hit-score">
                          <span className="hit-score-bar">
                            <i style={{ width: `${Math.round(hit.score * 100)}%` }} />
                          </span>
                          {Math.round(hit.score * 100)}%
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <Empty
                icon="image"
                title="没有召回可售的相似灯具"
                text="可能是图片里没有清晰的灯具主体。试试换一张主体更完整的图，或改用文字条件筛选。"
                action={
                  <Link to="/search" className="btn btn-ghost btn-sm">
                    去筛选
                  </Link>
                }
              />
            )}
          </section>
          <div className="page-section">
            <Note tone="gray" icon="info">
              结果为按视觉相似度排序的「参考款」，不代表同款；相似度由颜色分布（34%）、结构纹理（28%）、
              低分辨率轮廓布局（38%）计算，并在同批候选中归一化，用于帮助你缩小范围。
              图搜服务不可用时，文字与条件检索仍然可用。
            </Note>
          </div>
        </>
      ) : null}
    </div>
  )
}
