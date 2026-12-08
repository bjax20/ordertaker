import { useEffect } from 'react'
import { cashierRows, iceLabel, sugarLabel } from '../lib/order'
import type { OrderLine } from '../lib/types'

interface Props {
  lines: OrderLine[]
  onEdit: () => void
  onSplit: () => void
  onFinish: () => void
}

type OrientationLock = ScreenOrientation & { lock?: (o: string) => Promise<void> }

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
    await document.documentElement.requestFullscreen?.()
    await (screen.orientation as OrientationLock).lock?.('landscape')
  } catch {
    /* iOS and desktop refuse: the layout still reads in portrait */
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
      <div className="count">
        {lines.length} DRINK{lines.length === 1 ? '' : 'S'}
      </div>
      <ol className="rows">
        {rows.map((r) => (
          <li key={r.key}>
            <div className="size">
              {r.size === 'LRG' ? 'LARGE' : 'REGULAR'}
              {r.qty > 1 && <span className="qty"> ×{r.qty}</span>}
            </div>
            <div className="what">
              <div className="name">{r.drink}</div>
              <div className="opts">
                {sugarLabel(r.sugar)} · {iceLabel(r.ice)}
              </div>
              {r.toppings.length > 0 && <div className="tops">+ {r.toppings.join(', ')}</div>}
            </div>
          </li>
        ))}
      </ol>
      <nav className="card-actions">
        <button onClick={goLandscape}>Rotate</button>
        <button onClick={leave(onEdit)}>Unlock &amp; edit</button>
        <button onClick={leave(onSplit)}>Split bill</button>
        <button onClick={leave(onFinish)}>Finish</button>
      </nav>
    </main>
  )
}
