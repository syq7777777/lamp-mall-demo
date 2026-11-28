import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import * as api from '../../api'
import type { Address } from '../../types'
import { Icon } from '../../components/Icon'
import { Note, Sheet } from '../../components/ui'
import { errorMessage, useApp } from '../../state/AppContext'

const empty = { receiver: '', phone: '', region: '', detail: '' }

export const Me = () => {
  const { user, logout, toast } = useApp()
  const navigate = useNavigate()
  const [addresses, setAddresses] = useState<Address[]>([])
  const [sheet, setSheet] = useState(false)
  const [form, setForm] = useState(empty)
  const [editing, setEditing] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const load = () => {
    api.listAddresses().then(setAddresses).catch(() => undefined)
  }

  useEffect(() => {
    load()
  }, [])

  const openNew = () => {
    setForm(empty)
    setEditing(null)
    setFormError(null)
    setSheet(true)
  }

  const openEdit = (a: Address) => {
    setForm({ receiver: a.receiver, phone: a.phone, region: a.region, detail: a.detail })
    setEditing(a.id)
    setFormError(null)
    setSheet(true)
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    try {
      await api.saveAddress({ ...form, id: editing ?? undefined })
      setSheet(false)
      load()
      toast('地址已保存', 'success')
    } catch (err) {
      setFormError(errorMessage(err))
    }
  }

  const remove = async (id: string) => {
    try {
      await api.removeAddress(id)
      load()
      toast('地址已删除', 'success')
    } catch (err) {
      toast(errorMessage(err), 'error')
    }
  }

  const resetDemo = () => {
    api.resetDemoData()
    toast('演示数据已重置，请重新登录', 'success')
    setTimeout(() => {
      void logout()
      navigate('/login')
    }, 600)
  }

  const initial = user?.name.slice(-2) ?? '访客'

  return (
    <div className="page me-page">
      <header className="me-head">
        <div className="me-avatar">{initial}</div>
        <div>
          <h1>{user?.name ?? '未登录'}</h1>
          <p className="tiny">{user ? `${user.phone} · 顾客账号` : '登录后可下单、查看订单与评价'}</p>
        </div>
      </header>

      <div className="me-actions">
        <Link to="/orders" className="me-action">
          <Icon name="receipt" size={20} />
          <span>我的订单</span>
        </Link>
        <Link to="/image-search" className="me-action">
          <Icon name="camera" size={20} />
          <span>以图搜图</span>
        </Link>
        <Link to="/search" className="me-action">
          <Icon name="search" size={20} />
          <span>逛逛灯具</span>
        </Link>
      </div>

      <section className="panel">
        <div className="panel-title-row">
          <h2 className="panel-title">收货地址</h2>
          <button className="btn btn-quiet btn-sm" onClick={openNew}>
            <Icon name="plus" size={15} /> 新增
          </button>
        </div>
        {addresses.length ? (
          <ul className="me-address-list">
            {addresses.map((a) => (
              <li key={a.id}>
                <div>
                  <strong>
                    {a.receiver} <span className="muted tiny">{a.phone}</span>
                    {a.isDefault ? <span className="badge badge-amber">默认</span> : null}
                  </strong>
                  <p className="tiny muted">
                    {a.region} {a.detail}
                  </p>
                </div>
                <div className="row">
                  <button className="icon-btn" onClick={() => openEdit(a)} aria-label="编辑地址">
                    <Icon name="edit" size={17} />
                  </button>
                  <button className="icon-btn" onClick={() => void remove(a.id)} aria-label="删除地址">
                    <Icon name="trash" size={17} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted tiny">还没有收货地址，下单前可以先添加一条。</p>
        )}
      </section>

      <section className="panel">
        <h2 className="panel-title">演示与账号</h2>
        <div className="me-list">
          <button onClick={() => setConfirmReset(true)}>
            <span>
              <Icon name="refresh" size={18} /> 重置演示数据
            </span>
            <Icon name="chevronRight" size={16} />
          </button>
          <Link to="/login">
            <span>
              <Icon name="user" size={18} /> 切换账号
            </span>
            <Icon name="chevronRight" size={16} />
          </Link>
          <button
            onClick={() => {
              void logout()
              toast('已退出登录')
              navigate('/')
            }}
          >
            <span>
              <Icon name="logout" size={18} /> 退出登录
            </span>
            <Icon name="chevronRight" size={16} />
          </button>
        </div>
      </section>

      <Note tone="gray" icon="info">
        这是课程作业演示：支付走的是模拟收银台，不产生真实扣款与退款；顾客与商家共用同一份本地数据，
        重置后恢复初始样例。
      </Note>

      {confirmReset ? (
        <div className="overlay overlay-center" onClick={() => setConfirmReset(false)} role="presentation">
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-title">重置演示数据？</div>
            <p className="muted" style={{ margin: '10px 0 18px' }}>
              会清空本次新增的商品、报价、订单与评价，并恢复初始样例数据，当前账号会退出登录。
            </p>
            <div className="row">
              <button className="btn btn-ghost btn-block" onClick={() => setConfirmReset(false)}>
                先不重置
              </button>
              <button className="btn btn-primary btn-block" onClick={resetDemo}>
                确认重置
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {sheet ? (
        <Sheet title={editing ? '编辑收货地址' : '新增收货地址'} onClose={() => setSheet(false)}>
          <form className="col" onSubmit={save}>
            <div className="field">
              <label htmlFor="me-receiver">收货人</label>
              <input
                id="me-receiver"
                className="input"
                value={form.receiver}
                onChange={(e) => setForm({ ...form, receiver: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="me-phone">手机号</label>
              <input
                id="me-phone"
                className="input"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                inputMode="tel"
              />
            </div>
            <div className="field">
              <label htmlFor="me-region">所在地区</label>
              <input
                id="me-region"
                className="input"
                value={form.region}
                onChange={(e) => setForm({ ...form, region: e.target.value })}
                placeholder="省 / 市 / 区"
              />
            </div>
            <div className="field">
              <label htmlFor="me-detail">详细地址</label>
              <textarea
                id="me-detail"
                className="textarea"
                value={form.detail}
                onChange={(e) => setForm({ ...form, detail: e.target.value })}
              />
            </div>
            {formError ? <div className="field-error">{formError}</div> : null}
            <button className="btn btn-primary btn-block" type="submit">
              保存
            </button>
          </form>
        </Sheet>
      ) : null}
    </div>
  )
}
