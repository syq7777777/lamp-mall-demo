import { useState, type ReactNode } from 'react'
import { Icon } from '../../components/Icon'

export const ReviewModal = ({
  title,
  subtitle,
  children,
  onClose,
  onApprove,
  onReject,
  done,
}: {
  title: string
  subtitle?: string
  children: ReactNode
  onClose: () => void
  onApprove?: (note: string) => void
  onReject?: (note: string) => void
  done?: boolean
}) => {
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)

  const reject = () => {
    if (!note.trim()) {
      setError('驳回时必须填写审核意见')
      return
    }
    setError(null)
    onReject?.(note)
  }

  return (
    <div className="overlay overlay-center" onClick={onClose} role="presentation">
      <div className="modal review-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="sheet-head">
          <div>
            <div className="sheet-title">{title}</div>
            {subtitle ? <p className="tiny muted" style={{ marginTop: 3 }}>{subtitle}</p> : null}
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="关闭">
            <Icon name="close" size={20} />
          </button>
        </div>

        <div className="review-body">{children}</div>

        {done ? null : (
          <>
            <div className="field" style={{ marginTop: 16 }}>
              <label htmlFor="review-note">审核意见（驳回时必填）</label>
              <textarea
                id="review-note"
                className="textarea"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="例如：主图存在水印，请更换后重新提交"
              />
            </div>
            {error ? <div className="field-error">{error}</div> : null}
            <div className="review-actions">
              <button className="btn btn-ghost" onClick={onClose}>
                取消
              </button>
              <button className="btn btn-danger" onClick={reject}>
                驳回
              </button>
              <button className="btn btn-primary" onClick={() => onApprove?.(note)}>
                通过
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
