import { useEffect, useState } from 'react'
import * as api from '../../api'
import { bootstrapCloud } from '../../api/cloudSync'
import type { User } from '../../types'
import { Icon } from '../../components/Icon'
import { Loading } from '../../components/ui'
import { errorMessage, useApp } from '../../state/AppContext'

const roleLabel: Record<User['role'], string> = {
  customer: '顾客',
  merchant: '商家',
  admin: '平台管理员',
}

const roleTone: Record<User['role'], string> = {
  customer: 'badge-gray',
  merchant: 'badge-blue',
  admin: 'badge-amber',
}

export const AdminUsers = ({ embedded = false, refreshToken = 0, onEditAdmin, onDeleteAdmin }: { embedded?: boolean; refreshToken?: number; onEditAdmin?: (user: User) => void; onDeleteAdmin?: (user: User) => void }) => {
  const { toast } = useApp()
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [active, setActive] = useState<User | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const load = () => {
    setLoading(true)
    bootstrapCloud()
      .catch(() => false)
      .then(() => api.listAdminUsers())
      .then(setUsers)
      .catch((err) => toast(errorMessage(err), 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshToken])

  const toggle = async () => {
    if (!active) return
    setBusy(true)
    try {
      const nextStatus = (active.status ?? 'active') === 'active' ? 'disabled' : 'active'
      await api.setUserStatus(active.id, nextStatus, note)
      toast(nextStatus === 'disabled' ? '账号已禁用' : '账号已恢复', 'success')
      setActive(null)
      setNote('')
      load()
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (u: User) => {
    const detail = u.role === 'customer' ? '将同时删除该客户的订单、评价和地址' : '仅删除账号本身'
    if (!window.confirm(`硬删除账号「${u.name}」？${detail}，删除后不可恢复。`)) return
    try {
      if (u.role === 'admin') await api.removeAdminAccount(u.id)
      else await api.deleteUserAccount(u.id)
      toast('账号已硬删除', 'success')
      load()
    } catch (err) {
      toast(errorMessage(err), 'error')
    }
  }

  return (
    <div className={embedded ? '' : 'admin-page'}>
      {!embedded ? (
        <header className="admin-head">
          <div>
            <h1>账号权限</h1>
            <p>按角色管理平台账号；禁用/恢复、删除账号都会写入审计日志。</p>
          </div>
          <button className="btn btn-ghost" onClick={load}>
            <Icon name="refresh" size={16} /> 刷新
          </button>
        </header>
      ) : null}

      {loading ? (
        <Loading text="正在读取账号" />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>账号</th>
                <th>手机号</th>
                <th>角色</th>
                <th>状态</th>
                <th style={{ width: 160 }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="admin-entity">
                      <span className="entity-avatar">{u.name.slice(0, 1)}</span>
                      <span>
                        <strong>{u.name}</strong>
                        <em className="tiny muted">{u.merchantId ? `商家 ${u.merchantId}` : '—'}</em>
                      </span>
                    </div>
                  </td>
                  <td className="mono tiny">{u.phone}</td>
                  <td>
                    <span className={`badge ${roleTone[u.role]}`}>{roleLabel[u.role]}</span>
                  </td>
                  <td>
                    <span className={`badge ${(u.status ?? 'active') === 'active' ? 'badge-green' : 'badge-red'}`}>
                      {(u.status ?? 'active') === 'active' ? '正常' : '已禁用'}
                    </span>
                  </td>
                  <td>
                    {u.role === 'admin' ? (
                      <div className="row-actions">
                        <button className="btn btn-ghost btn-sm" onClick={() => onEditAdmin && onEditAdmin(u)}>编辑权限</button>
                        <button className="btn btn-quiet btn-sm" onClick={() => onDeleteAdmin && onDeleteAdmin(u)}>删除账号</button>
                      </div>
                    ) : (
                      <div className="row-actions">
                        <button className="btn btn-quiet btn-sm" onClick={() => setActive(u)}>
                          {(u.status ?? 'active') === 'active' ? '禁用账号' : '恢复账号'}
                        </button>
                        <button className="btn btn-ghost btn-sm" onClick={() => void remove(u)}>删除账号</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {active ? (
        <div className="overlay overlay-center" onClick={() => setActive(null)} role="presentation">
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="sheet-head">
              <div className="sheet-title">
                {(active.status ?? 'active') === 'active' ? '禁用账号' : '恢复账号'} · {active.name}
              </div>
              <button className="icon-btn" onClick={() => setActive(null)} aria-label="关闭">
                <Icon name="close" size={20} />
              </button>
            </div>
            <p className="tiny muted">
              禁用后该账号无法登录，已登录的会话下一次请求也会被拒绝；恢复后可正常使用。
            </p>
            <div className="field" style={{ marginTop: 12 }}>
              <label htmlFor="user-status-note">原因（写入审计日志）</label>
              <textarea
                id="user-status-note"
                className="textarea"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="例如：多次提交虚假资质材料"
              />
            </div>
            <div className="review-actions">
              <button className="btn btn-ghost" onClick={() => setActive(null)}>
                取消
              </button>
              <button
                className={`btn ${(active.status ?? 'active') === 'active' ? 'btn-danger' : 'btn-primary'}`}
                disabled={busy}
                onClick={() => void toggle()}
              >
                {(active.status ?? 'active') === 'active' ? '确认禁用' : '确认恢复'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
