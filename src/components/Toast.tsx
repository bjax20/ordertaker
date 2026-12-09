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

/** Message at the top (green, or red for removals), optionally with one action such as Undo. Auto-dismisses after 4s. */
export function Toast({ message, actionLabel, tone = 'success', onAction, onDismiss }: Props) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 4000)
    return () => clearTimeout(t)
  }, [message, onDismiss])

  return (
    <div className={`toast ${tone} ${actionLabel ? '' : 'plain'}`} role="status">
      {!actionLabel && <Icon name="check" size={18} />}
      <span>{message}</span>
      {actionLabel && <button onClick={onAction}>{actionLabel}</button>}
    </div>
  )
}
