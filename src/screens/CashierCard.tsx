import { useEffect } from 'react'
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

type OrientationLock = ScreenOrientation & { lock?: (o: string) => Promise<void> }

/** Rotation lock only exists on touch browsers that allow it (mainly Android Chrome). */
const canRotate =
  typeof window !== 'undefined' &&
  window.matchMedia('(pointer: coarse)').matches &&
  typeof (screen.orientation as OrientationLock | undefined)?.lock === 'function' &&
  typeof document.documentElement.requestFullscreen === 'function'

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

async function goLandscape() {
  try {
    await document.documentElement.requestFullscreen()
    await (screen.orientation as OrientationLock).lock?.('landscape')
  } catch {
    /* refused: the layout still reads in portrait */
  }
}

export function CashierCard({ lines, onEdit, onSplit, onFinish }: Props) {
  useWakeLock()
  const rows = cashierRows(lines)

  const leave = (fn: () => void) => () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    fn()
  }

  return (
    <main className="card">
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
        <button className="pill ghost small" onClick={leave(onEdit)}>
          <Icon name="back" size={16} /> Back
        </button>
        {canRotate && (
          <button className="pill ghost small" onClick={goLandscape}>
            Rotate
          </button>
        )}
        <button className="pill ghost small" onClick={leave(onSplit)}>
          Split bill
        </button>
        <ConfirmButton
          className="pill primary small"
          title="Finish this order?"
          message="Done at the counter? This clears the order so you can start a new one."
          confirmText="Finish order"
          onConfirm={leave(onFinish)}
        >
          Finish
        </ConfirmButton>
      </nav>
    </main>
  )
}
