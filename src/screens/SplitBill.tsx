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
    <main className="split">
      <header className="bar">
        <h1>Who owes what</h1>
        <button className="link" onClick={onBack}>
          Back
        </button>
      </header>
      <ul className="bills">
        {bills.map((b) => (
          <li key={b.person}>
            <span>{b.person}</span>
            <strong>{peso(b.total)}</strong>
          </li>
        ))}
        <li className="grand">
          <span>Total</span>
          <strong>{peso(total)}</strong>
        </li>
      </ul>
      <p className="fine">Prices may vary by branch.</p>
      <button className="primary big with-icon" onClick={copy}>
        {status === 'copied' ? (
          <>
            <Icon name="check" size={18} /> Copied. Paste it in the group chat
          </>
        ) : (
          'Copy for group chat'
        )}
      </button>
      {status === 'failed' && (
        <>
          <p className="hint">Your browser blocked copying. Press and hold the text below to copy it.</p>
          <pre className="copy-text">{text}</pre>
        </>
      )}
    </main>
  )
}
