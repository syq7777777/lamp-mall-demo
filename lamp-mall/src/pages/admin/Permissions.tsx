import { useEffect, useState } from 'react'
import * as api from '../../api'
import type { User } from '../../types'
import { Empty, Loading, Modal } from '../../components/ui'
import { errorMessage, useApp } from '../../state/AppContext'

export const AdminPermissions = () => {
  const { toast } = useApp()
  const [rows, setRows] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<User | null>(null)
  const [checked, setChecked] = useState<string[]>([])
  const [title, setTitle] = useState('')

  const load = () => {
    setLoading(true)
    api.listAdminAccounts().then(setRows).catch((e) => toast(errorMessage(e), 'error')).finally(() => setLoading(false))
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [])

  const open = (user: User) => {
    setEditing(user)
    setTitle(user.title || '')
    setChecked(user.permissions || api.PLATFORM_MODULES.map((m) => m.key))
  }

  const save = async () => {
    if (!editing) return
    try {
      await api.saveAdminPermissions(editing.id, checked, title)
      toast('权限已保存', 'success')
      setEditing(null)
      load()
    } catch (e) {
      toast(errorMessage(e), 'error')
    }
  }

  const remove = async (user: User) => {
    if (!window.confirm(`删除管理账号「${user.name}」？`)) return
    try { await api.removeAdminAccount(user.id); toast('已删除', 'success'); load() } catch (e) { toast(errorMessage(e), 'error') }
  }

  const create = async () => {
    const username = window.prompt('账号名')
    if (!username) return
    const phone = window.prompt('手机号')
    if (!phone) return
    const name = window.prompt('姓名')
    if (!name) return
    const password = window.prompt('初始密码（至少 6 位）')
    if (!password) return
    try {
      await api.createAdminAccount({
        username,
        phone,
        name,
        title: '管理员',
        password,
        permissions: api.PLATFORM_MODULES.map((m) => m.key),
      })
      toast('管理账号已创建', 'success')
      load()
    } catch (e) {
      toast(errorMessage(e), 'error')
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-head"><div><h1>用户权限</h1><p>管理平台账号职务与可操作模块；未勾选的模块在侧边栏置灰。</p></div></header>
      <div className="row" style={{ marginBottom: 14 }}>
        <button className="btn btn-primary" onClick={() => void create()}>新建权限账号</button>
      </div>
      {loading ? <Loading text="正在读取账号" /> : rows.length ? (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>职务</th><th>昵称</th><th>电话</th><th>姓名</th><th>权限模块</th><th>操作</th></tr></thead>
          <tbody>{rows.map((u) => (
            <tr key={u.id}>
              <td>{u.title || '管理员'}</td>
              <td>{u.name}</td>
              <td>{u.phone}</td>
              <td>{u.username || u.name}</td>
              <td className="tiny muted">{u.permissions?.length ? `${u.permissions.length} 个模块` : '全部模块'}</td>
              <td><div className="row-actions"><button className="btn btn-ghost btn-sm" onClick={() => open(u)}>编辑权限</button><button className="btn btn-quiet btn-sm" onClick={() => void remove(u)}>删除</button></div></td>
            </tr>
          ))}</tbody>
        </table></div>
      ) : <Empty title="没有管理账号" text="当前只有登录账号。" />}
      {editing ? <Modal title={`编辑权限 · ${editing.name}`} onClose={() => setEditing(null)} footer={<><button className="btn btn-ghost" onClick={() => setEditing(null)}>取消</button><button className="btn btn-primary" onClick={() => void save()}>保存</button></>}>
        <div className="field"><label>职务</label><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div className="col" style={{ gap: 8, marginTop: 12 }}>{api.PLATFORM_MODULES.map((m) => (
          <label key={m.key} className="tiny" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input type="checkbox" checked={checked.includes(m.key)} onChange={() => setChecked((p) => p.includes(m.key) ? p.filter((x) => x !== m.key) : [...p, m.key])} />{m.label}
          </label>
        ))}</div>
      </Modal> : null}
    </div>
  )
}
