import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icon'

interface Props {
  message: string
  /** Leave out for a plain confirmation with no button. */
  actionLabel?: string
  /** Green for success (default), red for something removed. */
  tone?: 'success' | 'danger'
  onAction: () => void
  onDismiss: () => void
  /** Called if the toast leaves while it has focus, to put focus somewhere sensible. Keep it stable. */
  onLeaveFocus?: () => void
}

/**
 * A small dark pill just above the bottom dock: a tea-colored check for confirmations, a quiet
 * trash icon for removals (with Undo). Auto-dismisses after 4s, or 8s when there's an Undo.
 *
 * With an Undo, focus moves onto it so keyboard and screen reader users can reach it in time,
 * and while a keyboard user is on it the toast stays until they move on.
 */
export function Toast({ message, actionLabel, tone = 'success', onAction, onDismiss, onLeaveFocus }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const action = useRef<HTMLButtonElement>(null)
  const [held, setHeld] = useState(false)

  useEffect(() => {
    if (actionLabel) action.current?.focus({ preventScroll: true })
  }, [message, actionLabel])

  useEffect(() => {
    if (held) return
    const t = setTimeout(
      () => {
        if (box.current?.contains(document.activeElement)) onLeaveFocus?.()
        onDismiss()
      },
      actionLabel ? 8000 : 4000,
    )
    return () => clearTimeout(t)
  }, [message, actionLabel, held, onDismiss, onLeaveFocus])

  return (
    <div
      ref={box}
      className={`toast ${tone} ${actionLabel ? '' : 'plain'}`}
      role="status"
      // Held only for keyboard focus (it shows a ring); a finger's tap shouldn't pin it on screen.
      onFocus={(e) => setHeld(e.target.matches(':focus-visible'))}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHeld(false)}
    >
      <span className="toast-icon" aria-hidden="true">
        <Icon name={tone === 'danger' ? 'trash' : 'check'} size={tone === 'danger' ? 15 : 13} />
      </span>
      <span className="toast-text">{message}</span>
      {actionLabel && (
        <button ref={action} onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  )
}
