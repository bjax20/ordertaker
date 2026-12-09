import { useEffect, useRef, useState, type ReactNode } from 'react'

interface Props {
  className?: string
  /** Sheet heading, phrased as a question: "Start a new order?" */
  title: string
  /** What will be lost, in one or two short sentences. */
  message: ReactNode
  /** Label on the black confirm button, e.g. "Start over". */
  confirmText: string
  /** Set false to act right away (e.g. nothing would be lost). Default true. */
  ask?: boolean
  onConfirm: () => void
  children: ReactNode
}

/** A button for a destructive action that asks first in a centered dialog. */
export function ConfirmButton({ className = '', title, message, confirmText, ask = true, onConfirm, children }: Props) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button className={className} onClick={() => (ask ? setOpen(true) : onConfirm())}>
        {children}
      </button>
      {open && (
        <ConfirmSheet
          title={title}
          message={message}
          confirmText={confirmText}
          onCancel={() => setOpen(false)}
          onConfirm={() => {
            setOpen(false)
            onConfirm()
          }}
        />
      )}
    </>
  )
}

interface SheetProps {
  title: string
  message: ReactNode
  confirmText: string
  onConfirm: () => void
  onCancel: () => void
}

/** Native modal <dialog>: traps focus, closes on Esc, and blocks the page behind it. */
function ConfirmSheet({ title, message, confirmText, onConfirm, onCancel }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="sheet-title"
      onCancel={(e) => {
        e.preventDefault()
        onCancel()
      }}
      // A tap on the dimmed backdrop (the dialog element itself, outside the card) cancels.
      onClick={(e) => e.target === e.currentTarget && onCancel()}
    >
      <div className="sheet-card">
        <h2 id="sheet-title" className="sheet-title">
          {title}
        </h2>
        <p className="sheet-message">{message}</p>
        <div className="sheet-actions">
          <button className="pill primary" onClick={onConfirm}>
            {confirmText}
          </button>
          <button className="pill ghost" onClick={onCancel} autoFocus>
            Cancel
          </button>
        </div>
      </div>
    </dialog>
  )
}
