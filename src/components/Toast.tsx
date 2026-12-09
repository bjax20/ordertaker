import { useEffect } from 'react'
import { Icon } from './Icon'

interface Props {
  message: string
  /** Leave out for a plain confirmation with no button. */
  actionLabel?: string
  /** Green for success (default), red for something removed. */
  tone?: 'success' | 'danger'
  onAction: () => void
  onDismiss: () => void
}

/**
 * A small dark pill just above the bottom dock: a tea-colored check for confirmations, a quiet
 * trash icon for removals (with Undo). Auto-dismisses after 4s.
 */
export function Toast({ message, actionLabel, tone = 'success', onAction, onDismiss }: Props) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 4000)
    return () => clearTimeout(t)
  }, [message, onDismiss])

  return (
    <div className={`toast ${tone} ${actionLabel ? '' : 'plain'}`} role="status">
      <span className="toast-icon" aria-hidden="true">
        <Icon name={tone === 'danger' ? 'trash' : 'check'} size={tone === 'danger' ? 15 : 13} />
      </span>
      <span className="toast-text">{message}</span>
      {actionLabel && <button onClick={onAction}>{actionLabel}</button>}
    </div>
  )
}
