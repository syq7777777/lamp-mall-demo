import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'
import type { MerchantStatus, OfferStatus, OrderStatus, SpuStatus } from '../types'
import { merchantStatusMeta, offerStatusMeta, orderStatusMeta, spuStatusMeta } from '../lib/format'

export const StatusBadge = ({
  status,
  kind = 'order',
}: {
  status: OrderStatus | SpuStatus | OfferStatus | MerchantStatus
  kind?: 'order' | 'spu' | 'offer' | 'merchant'
}) => {
  const meta =
    kind === 'order'
      ? orderStatusMeta[status as OrderStatus]
      : kind === 'spu'
        ? spuStatusMeta[status as SpuStatus]
        : kind === 'offer'
          ? offerStatusMeta[status as OfferStatus]
          : merchantStatusMeta[status as MerchantStatus]
  return <span className={`badge badge-${meta.tone} badge-dot`}>{meta.label}</span>
}

export const Loading = ({ text = '载入中' }: { text?: string }) => (
  <div className="loading-block">
    <span className="spinner" />
    <span>{text}</span>
  </div>
)

export const Empty = ({
  icon = 'box',
  title,
  text,
  action,
}: {
  icon?: IconName
  title: string
  text?: string
  action?: ReactNode
}) => (
  <div className="empty">
    <div className="empty-icon">
      <Icon name={icon} size={28} />
    </div>
    <div className="empty-title">{title}</div>
    {text ? <p className="empty-text">{text}</p> : null}
    {action}
  </div>
)

export const Sheet = ({
  title,
  onClose,
  children,
  footer,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}) => (
  <div className="overlay" onClick={onClose} role="presentation">
    <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
      <div className="sheet-head">
        <div className="sheet-title">{title}</div>
        <button className="icon-btn" onClick={onClose} aria-label="关闭">
          <Icon name="close" size={20} />
        </button>
      </div>
      {children}
      {footer ? <div className="sheet-footer">{footer}</div> : null}
    </div>
  </div>
)

export const Modal = ({
  title,
  onClose,
  children,
  footer,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}) => (
  <div className="overlay overlay-center" onClick={onClose} role="presentation">
    <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
      <div className="sheet-head">
        <div className="sheet-title">{title}</div>
        <button className="icon-btn" onClick={onClose} aria-label="关闭">
          <Icon name="close" size={20} />
        </button>
      </div>
      {children}
      {footer ? <div className="modal-footer">{footer}</div> : null}
    </div>
  </div>
)

export const Stars = ({
  value,
  size = 16,
  onChange,
}: {
  value: number
  size?: number
  onChange?: (v: number) => void
}) => (
  <div className={`stars ${onChange ? 'stars-input' : ''}`} aria-label={`评分 ${value} 星`}>
    {[1, 2, 3, 4, 5].map((n) => (
      <button
        key={n}
        type="button"
        disabled={!onChange}
        onClick={() => onChange?.(n)}
        className={n <= Math.round(value) ? 'on' : ''}
        aria-label={`${n} 星`}
      >
        <Icon name="star" size={size} filled={n <= Math.round(value)} />
      </button>
    ))}
  </div>
)

export const Note = ({
  tone = 'gray',
  icon = 'info',
  children,
}: {
  tone?: 'amber' | 'red' | 'gray' | 'green' | 'dark'
  icon?: IconName
  children: ReactNode
}) => (
  <div className={`note note-${tone}`}>
    <Icon name={icon} size={16} />
    <div>{children}</div>
  </div>
)

export const ToastStack = ({
  toasts,
  onDismiss,
}: {
  toasts: { id: number; text: string; kind: 'info' | 'error' | 'success' }[]
  onDismiss: (id: number) => void
}) => (
  <div className="toast-stack" aria-live="polite">
    {toasts.map((t) => (
      <div
        key={t.id}
        className={`toast ${t.kind === 'error' ? 'toast-error' : ''}`}
        onClick={() => onDismiss(t.id)}
      >
        <Icon name={t.kind === 'error' ? 'alert' : t.kind === 'success' ? 'check' : 'info'} size={16} />
        <span>{t.text}</span>
      </div>
    ))}
  </div>
)
