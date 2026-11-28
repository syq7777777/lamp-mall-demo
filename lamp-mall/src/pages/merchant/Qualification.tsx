import { useEffect, useState, type FormEvent } from 'react'
import * as api from '../../api'
import type { Merchant } from '../../types'
import { Icon } from '../../components/Icon'
import { Loading, Note, StatusBadge } from '../../components/ui'
import { dateTime } from '../../lib/format'
import { errorMessage, useApp } from '../../state/AppContext'

export const MerchantQualification = () => {
  const { toast } = useApp()
  const [merchant, setMerchant] = useState<Merchant | null>(null)
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ brand: '', contactName: '', contactPhone: '', licenseNo: '' })
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = () => {
    api
      .getMerchantContext()
      .then((ctx) => {
        setMerchant(ctx.merchant)
        setForm({
          brand: ctx.merchant.brand,
          contactName: ctx.merchant.contactName,
          contactPhone: ctx.merchant.contactPhone,
          licenseNo: ctx.merchant.licenseNo,
        })
      })
      .catch((err) => toast(errorMessage(err), 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await api.submitQualification(form)
      toast('资质已提交，等待平台审核', 'success')
      load()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  if (loading || !merchant) return <Loading text="正在读取资质档案" />

  const editable = merchant.status === 'rejected'

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <h1>资质入驻</h1>
          <p>提交企业主体与资质材料，通过审核后才能发布商品与报价。</p>
        </div>
        <StatusBadge kind="merchant" status={merchant.status} />
      </header>

      {merchant.status === 'pending' ? (
        <Note tone="amber" icon="clock">
          资质已于 {dateTime(merchant.submittedAt ?? '')} 提交，平台正在审核。审核期间不能新建商品与报价，
          审核结果可在下方「审核记录」查看。
        </Note>
      ) : null}

      {merchant.status === 'approved' ? (
        <Note tone="green" icon="check">
          资质已通过（{dateTime(merchant.reviewedAt ?? '')}），当前可以创建商品、提交报价并处理订单。
          本课程作业不提供企业主体变更入口。
        </Note>
      ) : null}

      {merchant.status === 'rejected' ? (
        <Note tone="red" icon="alert">
          审核驳回：{merchant.reviewNote} 请按意见修正后重新提交。
        </Note>
      ) : null}

      <div className="admin-two-col">
        <section className="panel">
          <h2 className="panel-title">主体信息</h2>
          <form className="form-grid" onSubmit={submit}>
            <div className="field">
              <label htmlFor="brand">商家名称 / 店铺名</label>
              <input
                id="brand"
                className="input"
                value={form.brand}
                disabled={!editable}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="contactName">联系人</label>
              <input
                id="contactName"
                className="input"
                value={form.contactName}
                disabled={!editable}
                onChange={(e) => setForm({ ...form, contactName: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="contactPhone">联系电话</label>
              <input
                id="contactPhone"
                className="input"
                value={form.contactPhone}
                disabled={!editable}
                onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="licenseNo">统一社会信用代码</label>
              <input
                id="licenseNo"
                className="input"
                value={form.licenseNo}
                disabled={!editable}
                onChange={(e) => setForm({ ...form, licenseNo: e.target.value.toUpperCase() })}
                placeholder="15–18 位字母数字"
              />
            </div>
            <div className="field span-2">
              <label>营业执照与品牌授权（演示占位）</label>
              <div className="upload-placeholder">
                <Icon name="file" size={22} />
                <div>
                  <strong>business-license.pdf</strong>
                  <p className="tiny muted">已随主体信息提交，平台审核通过后受控访问</p>
                </div>
                <span className="badge badge-gray">受控文件</span>
              </div>
            </div>
            {error ? <div className="field-error span-2">{error}</div> : null}
            {editable ? (
              <div className="span-2 row">
                <button className="btn btn-primary" type="submit" disabled={busy}>
                  {busy ? '提交中…' : '重新提交审核'}
                </button>
                <span className="tiny muted">重复提交受状态约束，审核中不可再次提交。</span>
              </div>
            ) : null}
          </form>
        </section>

        <section className="panel">
          <h2 className="panel-title">审核记录</h2>
          <ol className="timeline">
            {[...merchant.history].reverse().map((h, i) => (
              <li key={`${h.at}-${i}`} className={i === 0 ? 'current' : ''}>
                <span className="timeline-dot" />
                <div>
                  <strong>{h.note}</strong>
                  <p className="tiny muted">
                    {dateTime(h.at)} · {h.operator}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <div className="kv-list">
            <div>
              <dt>审核状态</dt>
              <dd>
                <StatusBadge kind="merchant" status={merchant.status} />
              </dd>
            </div>
            <div>
              <dt>提交时间</dt>
              <dd>{merchant.submittedAt ? dateTime(merchant.submittedAt) : '—'}</dd>
            </div>
            <div>
              <dt>审核时间</dt>
              <dd>{merchant.reviewedAt ? dateTime(merchant.reviewedAt) : '—'}</dd>
            </div>
            <div>
              <dt>审核意见</dt>
              <dd>{merchant.reviewNote ?? '—'}</dd>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
