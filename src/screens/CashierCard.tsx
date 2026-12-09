import { useEffect, useState } from 'react'
import { ConfirmButton } from '../components/ConfirmButton'
import { Icon } from '../components/Icon'
import { cashierRows, iceLabel, sugarLabel, WHITE_PEARL_SWAP } from '../lib/order'
import type { OrderLine } from '../lib/types'

interface Props {
  lines: OrderLine[]
  onEdit: () => void
  onSplit: () => void
  onFinish: () => void
}

/** Phones and tablets: turning the receipt sideways helps when the cashier is across the counter. */
const canRotate = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

/** Keep the screen awake while the cashier is reading. */
function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    const request = async () => {
      try {
        lock = await navigator.wakeLock?.request('screen')
      } catch {
        /* not supported or denied: fine, card still works */
      }
    }
    const onVisible = () => document.visibilityState === 'visible' && request()
    request()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      lock?.release().catch(() => {})
    }
  }, [])
}

export function CashierCard({ lines, onEdit, onSplit, onFinish }: Props) {
  useWakeLock()
  const rows = cashierRows(lines)
  // Sideways is drawn with CSS (no fullscreen, so no browser banner); tap Rotate again to undo.
  const [sideways, setSideways] = useState(false)

  return (
    <main className={`card ${sideways ? 'sideways' : ''}`}>
      {/* One big receipt for the cashier: plain high-contrast text, in the order they key it into the till. */}
      <div className="card-inner">
        <article className="till">
          <ol className="rows">
            {rows.map((r) => (
              <li key={r.key}>
                <span className="qty num">{r.qty}×</span>
                <div className="row-body">
                  <div className="name">
                    {r.size === 'LRG' ? 'LARGE' : 'REGULAR'} {r.drink}
                  </div>
                  <div className="opts">
                    {sugarLabel(r.sugar)} · {iceLabel(r.ice)}
                  </div>
                  {r.whitePearl && <div className="tops">{WHITE_PEARL_SWAP}</div>}
                  {r.toppings.length > 0 && <div className="tops">+ {r.toppings.join(', ')}</div>}
                </div>
              </li>
            ))}
          </ol>

          <footer className="overall">
            <span className="mono">OVERALL</span>
            <strong>
              <span className="num">{lines.length}</span> DRINK{lines.length === 1 ? '' : 'S'}
            </strong>
          </footer>
        </article>
      </div>
      <nav className="card-actions" aria-label="Order actions">
        <button className="pill ghost small" onClick={onEdit}>
          <Icon name="back" size={16} /> Back
        </button>
        {canRotate && (
          <button className="pill ghost small rotate" onClick={() => setSideways((s) => !s)} aria-pressed={sideways}>
            {sideways ? 'Rotate back' : 'Rotate'}
          </button>
        )}
        <button className="pill ghost small" onClick={onSplit}>
          Split bill
        </button>
        <ConfirmButton
          className="pill primary small"
          title="Finish this order?"
          message="Done at the counter? This clears the order so you can start a new one."
          confirmText="Finish order"
          onConfirm={onFinish}
        >
          Finish
        </ConfirmButton>
      </nav>
    </main>
  )
}
