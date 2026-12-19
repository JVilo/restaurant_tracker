export type NoticeType = 'error' | 'success'

interface StatusBannerProps {
  message: string
  type: NoticeType
  onDismiss: () => void
}

export function StatusBanner({ message, type, onDismiss }: StatusBannerProps) {
  return (
    <div
      className={`status-banner status-banner-${type}`}
      role={type === 'error' ? 'alert' : 'status'}
      aria-live={type === 'error' ? 'assertive' : 'polite'}
    >
      <span>{message}</span>
      <button type="button" className="status-banner-dismiss" onClick={onDismiss} aria-label="Dismiss message">
        ×
      </button>
    </div>
  )
}
