import { useEffect, useMemo, useState } from 'react'
import * as api from '../../api'
import type { AuditLog } from '../../types'
import { Empty, Loading } from '../../components/ui'
import { dateTime } from '../../lib/format'
import { errorMessage, useApp } from '../../state/AppContext'

const typeLabel: Record<AuditLog['targetType'], string> = {
  merchant: '商家资质',
  product: '商品',
  offer: '报价',
  order: '订单',
  user: '账号',
  review: '评价',
  settings: '平台设置',
}

const filters: { key: AuditLog['targetType'] | 'all'; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'merchant', label: '商家资质' },
  { key: 'product', label: '商品' },
  { key: 'offer', label: '报价' },
  { key: 'order', label: '订单' },
  { key: 'user', label: '账号' },
  { key: 'review', label: '评价' },
  { key: 'settings', label: '平台设置' },
]

export const AdminAudit = () => {
  const { toast } = useApp()
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<AuditLog['targetType'] | 'all'>('all')

  useEffect(() => {
    api
      .seedAuditSamples()
      .then(setLogs)
      .catch((err) => toast(errorMessage(err), 'error'))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const shown = useMemo(
    () => (filter === 'all' ? logs : logs.filter((l) => l.targetType === filter)),
    [logs, filter],
  )

  const exportCsv = () => {
    if (!shown.length) return
    const escape = (value: string) => `"${String(value ?? '').replace(/"/g, '""')}"`
    const header = ['时间', '操作人', '动作', '对象类型', '对象', '变更前', '变更后', '备注']
    const rows = shown.map((log) => [
      dateTime(log.at),
      log.operatorName,
      log.action,
      typeLabel[log.targetType] || log.targetType,
      log.targetLabel,
      log.before,
      log.after,
      log.note,
    ])
    const csv = [header, ...rows].map((row) => row.map(escape).join(',')).join('\r\n')
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `审计日志-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <h1>审计日志</h1>
          <p>记录审核、订单介入、账号与评价处置：操作者、时间、对象、前后状态与意见。</p>
        </div>
        <div className="row"><span className="badge badge-gray">共 {logs.length} 条</span><button className="btn btn-ghost" disabled={!shown.length} onClick={exportCsv}>导出 CSV</button></div>
      </header>

      <div className="chip-row">
        {filters.map((f) => (
          <button key={f.key} className={`chip ${filter === f.key ? 'active' : ''}`} onClick={() => setFilter(f.key)}>
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Loading text="正在读取审计日志" />
      ) : shown.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>时间</th>
                <th>操作</th>
                <th>对象</th>
                <th>状态变化</th>
                <th>操作人</th>
                <th>意见 / 原因</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((log) => (
                <tr key={log.id}>
                  <td className="tiny muted nowrap">{dateTime(log.at)}</td>
                  <td>
                    <strong style={{ fontSize: 12.5 }}>{log.action}</strong>
                    <p className="tiny muted">{typeLabel[log.targetType]}</p>
                  </td>
                  <td className="tiny">{log.targetLabel}</td>
                  <td className="tiny nowrap">
                    {log.before} → {log.after}
                  </td>
                  <td className="tiny">{log.operatorName}</td>
                  <td className="tiny muted" style={{ maxWidth: 260 }}>
                    {log.note}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty icon="file" title="没有审计记录" text="切换筛选条件或完成一次审核操作后再看。" />
      )}
    </div>
  )
}
