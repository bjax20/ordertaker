import { useEffect, useState, type ReactNode } from 'react'

interface Props {
  className?: string
  confirmLabel: string
  onConfirm: () => void
  children: ReactNode
}

/** Two-tap destructive action: first tap arms it, second tap commits. Disarms after 3s. */
export function ConfirmButton({ className = '', confirmLabel, onConfirm, children }: Props) {
  const [armed, setArmed] = useState(false)

  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 3000)
    return () => clearTimeout(t)
  }, [armed])

  return (
    <button
      className={`${className} ${armed ? 'armed' : ''}`}
      aria-live="polite"
      onClick={() => (armed ? onConfirm() : setArmed(true))}
    >
      {armed ? confirmLabel : children}
    </button>
  )
}
