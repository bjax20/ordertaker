import { useEffect, useState } from 'react'
import { ConfirmButton } from '../components/ConfirmButton'
import { Icon } from '../components/Icon'
import { coffeeRows } from '../lib/coffee'
import { cashierRows, iceLabel, isCoffeeLine, isCoffeeMenu, ME, sugarLabel, WHITE_PEARL_SWAP } from '../lib/order'
import type { CoffeeLine, CoffeeMenu, Dining, OrderLine, StoreMenu, TeaLine } from '../lib/types'

interface Props {
  menu: StoreMenu
  lines: OrderLine[]
  dining?: Dining
  onEdit: () => void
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

/** Coffee shop rows: size, hot/iced and drink as it's said, then the extras, then the names for the cups. */
function CoffeeRows({ menu, lines }: { menu: CoffeeMenu; lines: CoffeeLine[] }) {
  return (
    <ol className="rows">
      {coffeeRows(menu, lines).map((r) => {
        // "Me" means no name was given: leave it off and the cashier asks, as usual.
        const names = r.names.filter((n) => n !== ME)
        return (
          <li key={r.key}>
            <span className="qty num">{r.qty}×</span>
            <div className="row-body">
              <div className="name">{r.title}</div>
              {r.extras.length > 0 && <div className="opts">{r.extras.join(' · ')}</div>}
              {names.length > 0 && <div className="tops">Name: {names.join(', ')}</div>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

function TeaRows({ lines }: { lines: TeaLine[] }) {
  return (
    <ol className="rows">
      {cashierRows(lines).map((r) => (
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
  )
}

export function CashierCard({ menu, lines, dining, onEdit, onFinish }: Props) {
  useWakeLock()
  // Sideways is drawn with CSS (no fullscreen, so no browser banner); tap Rotate again to undo.
  const [sideways, setSideways] = useState(false)

  return (
    <main className={`card ${sideways ? 'sideways' : ''}`}>
      {/* One big receipt for the cashier: plain high-contrast text, in the order they key it into the till. */}
      <div className="card-inner">
        <h1 className="sr-only">Show this to the cashier</h1>
        <article className="till">
          {isCoffeeMenu(menu) ? (
            <CoffeeRows menu={menu} lines={lines.filter(isCoffeeLine)} />
          ) : (
            <TeaRows lines={lines.filter((l): l is TeaLine => !isCoffeeLine(l))} />
          )}

          {dining && <p className="dining-line">{dining === 'here' ? 'FOR HERE (dine in)' : 'TO GO (take out)'}</p>}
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
          <Icon name="back" size={16} /> back
        </button>
        {canRotate && (
          <button className="pill ghost small rotate" onClick={() => setSideways((s) => !s)} aria-pressed={sideways}>
            {sideways ? 'rotate back' : 'rotate'}
          </button>
        )}
        <ConfirmButton
          className="pill primary small"
          title="Finish this order?"
          message="Done at the counter? This clears the order so you can start a new one."
          confirmText="Finish order"
          onConfirm={onFinish}
        >
          finish
        </ConfirmButton>
      </nav>
    </main>
  )
}
