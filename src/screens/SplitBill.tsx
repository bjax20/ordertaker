import { useState } from 'react'
import { peso, splitBill, splitBillText } from '../lib/order'
import type { OrderLine, StoreMenu } from '../lib/types'

interface Props {
  menu: StoreMenu
  lines: OrderLine[]
  onBack: () => void
}

export function SplitBill({ menu, lines, onBack }: Props) {
  const [copied, setCopied] = useState(false)
  const bills = splitBill(menu, lines)
  const total = bills.reduce((s, b) => s + b.total, 0)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(splitBillText(menu, lines))
      setCopied(true)
    } catch {
      alert(splitBillText(menu, lines))
    }
  }

  return (
    <main className="split">
      <header className="bar">
        <h1>Who owes what</h1>
        <button className="link" onClick={onBack}>Back</button>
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
      <button className="primary big" onClick={copy}>
        {copied ? 'Copied! Paste it in the group chat' : 'Copy for group chat'}
      </button>
    </main>
  )
}
