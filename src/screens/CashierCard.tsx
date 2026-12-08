import { useEffect } from 'react'
import { ConfirmButton } from '../components/ConfirmButton'
import { cashierRows, iceLabel, sugarLabel } from '../lib/order'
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
      <div className="card-inner">
        <div className="count">
          {lines.length} DRINK{lines.length === 1 ? '' : 'S'}
        </div>
        <ol className="rows">
          {rows.map((r) => (
            <li key={r.key}>
              <div className="name">
                <span className="qty">{r.qty} ×</span>
                {r.size === 'LRG' ? 'LARGE' : 'REGULAR'} {r.drink}
              </div>
              <div className="opts">
                {sugarLabel(r.sugar)} · {iceLabel(r.ice)}
              </div>
              {r.toppings.length > 0 && <div className="tops">+ {r.toppings.join(', ')}</div>}
            </li>
          ))}
        </ol>
      </div>
      <nav className="card-actions" aria-label="Order actions">
        {canRotate && <button onClick={goLandscape}>Rotate</button>}
        <button onClick={leave(onEdit)}>Edit</button>
        <button onClick={leave(onSplit)}>Split bill</button>
        <ConfirmButton confirmLabel="Tap again to clear" onConfirm={leave(onFinish)}>
          Finish
        </ConfirmButton>
      </nav>
    </main>
  )
}
