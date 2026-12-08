import { useEffect } from 'react'

interface Props {
  message: string
  actionLabel: string
  onAction: () => void
  onDismiss: () => void
}

/** Bottom snackbar with one action, e.g. Undo. Auto-dismisses after 5s. */
export function Toast({ message, actionLabel, onAction, onDismiss }: Props) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 5000)
    return () => clearTimeout(t)
  }, [message, onDismiss])

  return (
    <div className="toast" role="status">
      <span>{message}</span>
      <button onClick={onAction}>{actionLabel}</button>
    </div>
  )
}
