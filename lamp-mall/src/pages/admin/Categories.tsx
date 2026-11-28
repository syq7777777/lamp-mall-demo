import { useEffect, useState } from 'react'
import * as api from '../../api'
import type { Category } from '../../types'
import { Icon } from '../../components/Icon'
import { Empty, Loading, Modal } from '../../components/ui'
import { errorMessage, useApp } from '../../state/AppContext'

export const AdminCategories = () => {
  const { toast } = useApp()
  const [rows, setRows] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Category | null>(null)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', en: '', desc: '' })

  const load = () => {
    setLoading(true)
    api.getCategories().then(setRows).catch((err) => toast(errorMessage(err), 'error')).finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const edit = (cat?: Category) => {
    setEditing(cat || null)
    setForm({ name: cat?.name || '', en: cat?.en || '', desc: cat?.desc || '' })
    setOpen(true)
  }

  const save = async () => {
    try {
      await api.saveCategory({ id: editing?.id, ...form })
      toast(editing ? '分类已更新' : '分类已添加', 'success')
      setOpen(false)
      load()
    } catch (err) {
      toast(errorMessage(err), 'error')
    }
  }

  const remove = async (cat: Category) => {
    if (!window.confirm(`删除分类「${cat.name}」？`)) return
    try {
      await api.removeCategory(cat.id)
      toast('分类已删除', 'success')
      load()
    } catch (err) {
      toast(errorMessage(err), 'error')
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <h1>商品分类</h1>
          <p>维护商城分类；分类下还有商品时不能删除。</p>
        </div>
        <button className="btn btn-primary" onClick={() => edit()}>
          <Icon name="plus" size={16} /> 新增分类
        </button>
      </header>

      {loading ? (
        <Loading text="正在读取分类" />
      ) : rows.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>分类ID</th><th>名称</th><th>英文</th><th>描述</th><th style={{ width: 160 }}>操作</th></tr>
            </thead>
            <tbody>
              {rows.map((cat) => (
                <tr key={cat.id}>
                  <td className="tiny muted">{cat.id}</td>
                  <td><strong>{cat.name}</strong></td>
                  <td>{cat.en || '—'}</td>
                  <td className="tiny muted">{cat.desc || '—'}</td>
                  <td>
                    <div className="row-actions">
                      <button className="btn btn-ghost btn-sm" onClick={() => edit(cat)}>编辑</button>
                      <button className="btn btn-quiet btn-sm" onClick={() => void remove(cat)}>删除</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="还没有分类" text="点击新增分类创建。" />
      )}

      {open ? (
        <Modal
          title={editing ? '编辑分类' : '新增分类'}
          onClose={() => setOpen(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setOpen(false)}>取消</button>
              <button className="btn btn-primary" onClick={() => void save()}>保存</button>
            </>
          }
        >
          <div className="col" style={{ gap: 12 }}>
            <div className="field"><label>分类名称</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="field"><label>英文名</label><input className="input" value={form.en} onChange={(e) => setForm({ ...form, en: e.target.value })} /></div>
            <div className="field"><label>描述</label><input className="input" value={form.desc} onChange={(e) => setForm({ ...form, desc: e.target.value })} /></div>
          </div>
        </Modal>
      ) : null}
    </div>
  )
}
