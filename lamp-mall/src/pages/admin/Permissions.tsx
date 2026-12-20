import { useState } from 'react'
import * as api from '../../api'
import type { User } from '../../types'
import { Modal } from '../../components/ui'
import { AdminUsers } from './Users'
import { errorMessage, useApp } from '../../state/AppContext'

export const AdminPermissions = () => {
  const { user, toast, refreshUser } = useApp()
  const [refreshKey, setRefreshKey] = useState(0)
  const [editing, setEditing] = useState<User | null>(null)
  const [checked, setChecked] = useState<string[]>([])
  const [title, setTitle] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordBusy, setPasswordBusy] = useState(false)
  const [newAccount, setNewAccount] = useState({ username: '', phone: '', name: '', password: '', title: '管理员' })
  const [newChecked, setNewChecked] = useState<string[]>(api.PLATFORM_MODULES.map((m) => m.key))

  const open = (user: User) => {
    setEditing(user)
    setTitle(user.title || '')
    setChecked(user.permissions || api.PLATFORM_MODULES.map((m) => m.key))
  }

  const save = async () => {
    if (!editing) return
    try {
      await api.saveAdminPermissions(editing.id, checked, title)
      if (user && editing.id === user.id) refreshUser()
      toast('权限已保存', 'success')
      setEditing(null)
      setRefreshKey((n) => n + 1)
    } catch (e) {
      toast(errorMessage(e), 'error')
    }
  }

  const remove = async (user: User) => {
    if (!window.confirm(`硬删除管理账号「${user.name}」？删除后不可恢复。`)) return
    try { await api.removeAdminAccount(user.id); toast('管理账号已硬删除', 'success'); setRefreshKey((n) => n + 1) } catch (e) { toast(errorMessage(e), 'error') }
  }

  const submitPassword = async () => {
    if (passwordBusy) return
    if (!oldPassword) { toast('请输入原密码', 'error'); return }
    if (newPassword.length < 8) { toast('新密码至少 8 位', 'error'); return }
    if (newPassword !== confirmPassword) { toast('两次新密码不一致', 'error'); return }
    setPasswordBusy(true)
    try {
      await api.changeOwnPassword(oldPassword, newPassword)
      toast('登录密码已修改', 'success')
      refreshUser()
      setPasswordOpen(false)
      setOldPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (e) {
      toast(errorMessage(e), 'error')
    } finally {
      setPasswordBusy(false)
    }
  }

  const create = async () => {    try {
      await api.createAdminAccount({
        username: newAccount.username,
        phone: newAccount.phone,
        name: newAccount.name,
        title: newAccount.title || '管理员',
        password: newAccount.password,
        permissions: newChecked,
      })
      toast('管理账号已创建', 'success')
      setCreateOpen(false)
      setNewAccount({ username: '', phone: '', name: '', password: '', title: '管理员' })
      setRefreshKey((n) => n + 1)
    } catch (e) {
      toast(errorMessage(e), 'error')
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-head"><div><h1>账号权限</h1><p>统一管理平台账号状态、管理账号职务与可操作模块。</p></div><button className="btn btn-ghost" onClick={() => setRefreshKey((n) => n + 1)}>刷新账号</button></header>
      <div className="row" style={{ marginBottom: 14 }}>
        <button className="btn btn-primary" onClick={() => setCreateOpen(true)}>新建权限账号</button>
        <button className="btn btn-ghost" onClick={() => setPasswordOpen(true)}>修改我的密码</button>
      </div>
      {editing ? <Modal title={`编辑权限 · ${editing.name}`} onClose={() => setEditing(null)} footer={<><button className="btn btn-ghost" onClick={() => setEditing(null)}>取消</button><button className="btn btn-primary" onClick={() => void save()}>保存</button></>}>
        <div className="field"><label>职务</label><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div className="col" style={{ gap: 8, marginTop: 12 }}>{api.PLATFORM_MODULES.map((m) => (
          <label key={m.key} className="tiny" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input type="checkbox" checked={checked.includes(m.key)} onChange={() => setChecked((p) => p.includes(m.key) ? p.filter((x) => x !== m.key) : [...p, m.key])} />{m.label}
          </label>
        ))}</div>
      </Modal> : null}
      {createOpen ? (
        <Modal
          title="新建权限账号"
          onClose={() => setCreateOpen(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setCreateOpen(false)}>取消</button>
              <button className="btn btn-primary" onClick={() => void create()}>创建账号</button>
            </>
          }
        >
          <div className="col" style={{ gap: 10 }}>
            <div className="field"><label>账号名</label><input className="input" value={newAccount.username} onChange={(e) => setNewAccount({ ...newAccount, username: e.target.value })} /></div>
            <div className="field"><label>手机号</label><input className="input" value={newAccount.phone} onChange={(e) => setNewAccount({ ...newAccount, phone: e.target.value })} /></div>
            <div className="field"><label>姓名</label><input className="input" value={newAccount.name} onChange={(e) => setNewAccount({ ...newAccount, name: e.target.value })} /></div>
            <div className="field"><label>初始密码（至少 8 位）</label><input className="input" type="password" value={newAccount.password} onChange={(e) => setNewAccount({ ...newAccount, password: e.target.value })} /></div>
            <div className="field"><label>职务</label><input className="input" value={newAccount.title} onChange={(e) => setNewAccount({ ...newAccount, title: e.target.value })} /></div>
            <div className="col" style={{ gap: 6 }}>
              {api.PLATFORM_MODULES.map((m) => (
                <label key={m.key} className="tiny" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input type="checkbox" checked={newChecked.includes(m.key)} onChange={() => setNewChecked((prev) => prev.includes(m.key) ? prev.filter((x) => x !== m.key) : [...prev, m.key])} />
                  {m.label}
                </label>
              ))}
            </div>
          </div>
        </Modal>
      ) : null}
      {passwordOpen ? (
        <Modal
          title="修改我的登录密码"
          onClose={() => setPasswordOpen(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setPasswordOpen(false)}>取消</button>
              <button className="btn btn-primary" disabled={passwordBusy} onClick={() => void submitPassword()}>{passwordBusy ? '保存中…' : '保存新密码'}</button>
            </>
          }
        >
          <div className="col" style={{ gap: 10 }}>
            <div className="field"><label>原密码</label><input className="input" type="password" autoComplete="current-password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} /></div>
            <div className="field"><label>新密码（至少 8 位）</label><input className="input" type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></div>
            <div className="field"><label>再次输入新密码</label><input className="input" type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} /></div>
          </div>
        </Modal>
      ) : null}
      <h2 className="panel-title" style={{ marginTop: 28 }}>全部平台账号</h2>
      <AdminUsers embedded refreshToken={refreshKey} onEditAdmin={open} onDeleteAdmin={remove} />
    </div>
  )
}
