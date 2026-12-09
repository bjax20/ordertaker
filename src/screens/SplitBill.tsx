import { useState } from 'react'
import { Icon } from '../components/Icon'
import { peso, splitBill, splitBillText } from '../lib/order'
import type { OrderLine, StoreMenu } from '../lib/types'

interface Props {
  menu: StoreMenu
  lines: OrderLine[]
  onBack: () => void
}

export function SplitBill({ menu, lines, onBack }: Props) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  const bills = splitBill(menu, lines)
  const total = bills.reduce((s, b) => s + b.total, 0)
  const text = splitBillText(menu, lines)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <main className="screen split">
      <header className="bar">
        <button className="round" onClick={onBack} aria-label="Back">
          <Icon name="back" size={20} />
        </button>
        <span className="bar-title">{menu.name}</span>
        <span className="round-spacer" />
      </header>

      <div className="title-block">
        <h1 className="display-3">
          Who owes
          <br />
          what.
        </h1>
      </div>

      <ul className="card-box bills">
        {bills.map((b) => (
          <li key={b.person}>
            <span>{b.person}</span>
            <strong className="num">{peso(b.total)}</strong>
          </li>
        ))}
        <li className="grand">
          <span>Total</span>
          <strong className="num">{peso(total)}</strong>
        </li>
      </ul>
      <p className="fine center">Prices may vary by branch.</p>

      {status === 'failed' && (
        <>
          <p className="hint">Your browser blocked copying. Press and hold the text below to copy it.</p>
          <pre className="copy-text">{text}</pre>
        </>
      )}

      <footer className="dock">
        <div className="dock-inner">
          <button className="pill primary grow" onClick={copy}>
            {status === 'copied' ? (
              <>
                Copied. Paste it in the chat <Icon name="check" size={18} />
              </>
            ) : (
              <>
                Copy for group chat <Icon name="copy" size={18} />
              </>
            )}
          </button>
        </div>
      </footer>
    </main>
  )
}
