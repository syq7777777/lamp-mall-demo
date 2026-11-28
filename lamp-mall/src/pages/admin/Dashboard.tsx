import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import * as api from '../../api'
import { Icon } from '../../components/Icon'
import { Loading, StatusBadge } from '../../components/ui'
import { dateTime, money, orderStatusMeta } from '../../lib/format'
import { errorMessage, useApp } from '../../state/AppContext'
import type { OrderStatus } from '../../types'

export const AdminDashboard = () => {
  const { toast, user } = useApp()
  const can = (key: string) => !user?.permissions?.length || user.permissions.includes(key)
  const [stats, setStats] = useState<api.AdminStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .getAdminStats()
      .then(setStats)
      .catch((err) => toast(errorMessage(err), 'error'))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (loading || !stats) return <Loading text="正在汇总平台数据" />

  const pendingItems = [
    { label: '商家资质待审核', count: stats.pendingMerchants, to: '/merchants', icon: 'shield' as const },
    { label: '商品待审核', count: stats.pendingProducts, to: '/products', icon: 'box' as const },
    { label: '报价待审核', count: stats.pendingOffers, to: '/offers', icon: 'tag' as const },
    { label: '异常/进行中订单', count: stats.pendingExceptions, to: '/orders', icon: 'receipt' as const },
  ].filter((item) => can(item.to.replace(/^\//, '')))

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <h1>审核概览</h1>
          <p>平台关键审核队列、交易与账号概况；所有审核动作都会写入审计日志。</p>
        </div>
        <div className="row">
          {can('audit') ? <Link to="/audit" className="btn btn-ghost">
            <Icon name="file" size={16} /> 审计日志
          </Link> : null}
          {can('merchants') ? <Link to="/merchants" className="btn btn-primary">
            <Icon name="shield" size={16} /> 开始审核
          </Link> : null}
        </div>
      </header>

      <section className="stat-grid">
        {can('merchants') ? <div className="stat-card">
          <span className="stat-label">待审商家资质</span>
          <strong className="stat-value">{stats.pendingMerchants}</strong>
          <span className="stat-foot">共 {stats.merchants} 家入驻商家</span>
        </div> : null}
        {can('products') ? <div className="stat-card">
          <span className="stat-label">待审商品</span>
          <strong className="stat-value">{stats.pendingProducts}</strong>
          <span className="stat-foot">含新品与修改后重提</span>
        </div> : null}
        {can('offers') ? <div className="stat-card">
          <span className="stat-label">待审报价</span>
          <strong className="stat-value">{stats.pendingOffers}</strong>
          <span className="stat-foot">通过后才会对顾客展示</span>
        </div> : null}
        {can('orders') ? <div className="stat-card stat-card-dark">
          <span className="stat-label">平台成交额（订单口径）</span>
          <strong className="stat-value">
            <span className="price-symbol">¥</span>
            {money(stats.gmv)}
          </strong>
          <span className="stat-foot">共 {stats.totalOrders} 笔订单 · {stats.customers} 位顾客</span>
        </div> : null}
      </section>

      <div className="admin-two-col">
        <section className="panel">
          <div className="panel-title-row">
            <h2 className="panel-title">待办队列</h2>
            <span className="tiny muted">点击进入对应审核页</span>
          </div>
          <div className="queue-grid">
            {pendingItems.map((item) => (
              <Link key={item.label} to={item.to} className={`queue-card ${item.count ? 'has-work' : ''}`}>
                <span className="queue-icon">
                  <Icon name={item.icon} size={18} />
                </span>
                <span className="queue-main">
                  <strong>{item.label}</strong>
                  <em>{item.count ? `待处理 ${item.count} 项` : '暂无待办'}</em>
                </span>
                <span className="queue-count">{item.count}</span>
              </Link>
            ))}
          </div>

          {can('orders') ? (
            <>
              <h3 className="panel-subtitle">订单状态分布</h3>
              <div className="status-chips">
                {Object.keys(orderStatusMeta).map((key) => (
                  <div key={key} className="status-chip">
                    <StatusBadge status={key as OrderStatus} />
                    <strong>{stats.ordersByStatus[key] ?? 0}</strong>
                  </div>
                ))}
              </div>
            </>
          ) : null}
        </section>

        {can('audit') ? (
          <section className="panel">
            <div className="panel-title-row">
              <h2 className="panel-title">最近审计</h2>
              <Link to="/audit" className="link tiny">
                查看全部
              </Link>
            </div>
            <ul className="audit-mini">
              {stats.recentLogs.map((log) => (
                <li key={log.id}>
                  <span className="audit-dot" />
                  <div>
                    <strong>{log.action}</strong>
                    <p className="tiny muted">{log.targetLabel}</p>
                    <p className="tiny muted">
                      {dateTime(log.at)} · {log.operatorName}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      <section className="panel">
        <h2 className="panel-title">审核规则速览</h2>
        <div className="rule-grid">
          <div>
            <h4>商家资质</h4>
            <p>资质未通过前，商家不能发布商品与报价；驳回必须填写意见，商家可修订重提。</p>
          </div>
          <div>
            <h4>商品审核</h4>
            <p>审核通过后商品才是「已批准」，商家提交有效报价后才能上架展示。</p>
          </div>
          <div>
            <h4>报价审核</h4>
            <p>同一商家同一 SKU 只保留一条生效报价；新报价通过时旧报价自动失效。</p>
          </div>
          <div>
            <h4>审计留痕</h4>
            <p>审核、订单介入、账号与评价处置均记录操作者、时间、前后状态与意见。</p>
          </div>
        </div>
      </section>
    </div>
  )
}
