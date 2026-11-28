import { useEffect, useMemo, useState } from 'react'
import * as api from '../../api'
import type { AdminCatalogRow } from '../../api'
import { Icon } from '../../components/Icon'
import { Empty, Loading } from '../../components/ui'
import { errorMessage, useApp } from '../../state/AppContext'

export const AdminSpecs = () => {
  const { toast } = useApp()
  const [rows, setRows] = useState<AdminCatalogRow[]>([])
  const [loading, setLoading] = useState(true)
  const [keyword, setKeyword] = useState('')

  useEffect(() => {
    api
      .listAdminCatalog()
      .then(setRows)
      .catch((err) => toast(errorMessage(err), 'error'))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const skus = useMemo(
    () =>
      rows.flatMap((row) =>
        row.spu.skus?.map((sku) => ({
          spu: row.spu,
          sku,
          merchantName: row.merchantName,
        })) ?? [],
      ),
    [rows],
  )

  const shown = skus.filter((item) => {
    const spec = item.sku.spec || { power: '', colorTemp: '', size: '', material: '' }
    const text = `${item.spu.title} ${item.sku.id} ${item.sku.label} ${spec.power} ${spec.colorTemp} ${spec.size} ${spec.material}`.toLowerCase()
    return text.includes(keyword.trim().toLowerCase())
  })

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <h1>商品规格</h1>
          <p>平台全部 SKU 规格总览：功率、色温、尺寸、材质。</p>
        </div>
        <div className="row">
          <div className="search-inline">
            <Icon name="search" size={16} />
            <input className="input" placeholder="搜索商品、SKU 或规格" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
          </div>
        </div>
      </header>

      {loading ? (
        <Loading text="正在读取规格" />
      ) : shown.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>商品</th><th>商家</th><th>SKU ID</th><th>规格标签</th><th>功率</th><th>色温</th><th>尺寸</th><th>材质</th></tr>
            </thead>
            <tbody>
              {shown.map(({ spu, sku, merchantName }) => (
                <tr key={`${spu.id}-${sku.id}`}>
                  <td>
                    <div className="product-cell">
                      <img src={(spu.images && spu.images[0]) || ''} alt={spu.title} />
                      <strong>{spu.title}</strong>
                    </div>
                  </td>
                  <td className="tiny muted">{merchantName}</td>
                  <td className="tiny muted">{sku.id}</td>
                  <td>{sku.label}</td>
                  <td>{sku.spec?.power ?? '—'}</td>
                  <td>{sku.spec?.colorTemp ?? '—'}</td>
                  <td>{sku.spec?.size ?? '—'}</td>
                  <td>{sku.spec?.material ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="没有匹配的规格" text="换个关键词试试。" />
      )}
    </div>
  )
}
