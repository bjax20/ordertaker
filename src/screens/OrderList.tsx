import { iceLabel, linePrice, peso, splitBill, sugarLabel } from '../lib/order'
import type { OrderLine, StoreMenu } from '../lib/types'

interface Props {
  menu: StoreMenu
  lines: OrderLine[]
  onAdd: () => void
  onEdit: (line: OrderLine) => void
  onDelete: (id: string) => void
  onLock: () => void
  onSplit: () => void
  onCancel: () => void
}

export function OrderList({ menu, lines, onAdd, onEdit, onDelete, onLock, onSplit, onCancel }: Props) {
  const bills = splitBill(menu, lines)
  const total = bills.reduce((s, b) => s + b.total, 0)

  return (
    <main className="list">
      <header className="bar">
        <h1>{menu.name} order</h1>
        <button className="link" onClick={onCancel}>Cancel</button>
      </header>

      {lines.length === 0 ? (
        <p className="empty">No drinks yet. Tap below and pass the phone.</p>
      ) : (
        bills.map((b) => (
          <section key={b.person} className="person">
            <h2>
              {b.person} <span className="muted">{peso(b.total)}</span>
            </h2>
            {b.lines.map((l) => (
              <div key={l.id} className="line">
                <button className="line-body" onClick={() => onEdit(l)}>
                  <strong>
                    {menu.sizes[l.size]} · {l.drink}
                  </strong>
                  <span>
                    {sugarLabel(l.sugar)} · {iceLabel(l.ice)}
                    {l.toppings.length > 0 && ` · + ${l.toppings.join(', ')}`}
                  </span>
                  <span className="muted">{peso(linePrice(menu, l))} · tap to edit</span>
                </button>
                <button
                  className="icon"
                  aria-label={`Remove ${l.drink}`}
                  onClick={() => confirm(`Remove ${l.person}'s ${l.drink}?`) && onDelete(l.id)}
                >
                  ✕
                </button>
              </div>
            ))}
          </section>
        ))
      )}

      <div className="actions">
        <button className="secondary big" onClick={onAdd}>+ Add a drink</button>
        {lines.length > 0 && (
          <>
            <p className="total">
              <span>
                {lines.length} drink{lines.length === 1 ? '' : 's'}
              </span>
              <span>{peso(total)}</span>
            </p>
            <p className="fine" style={{ margin: '-0.5rem 0 0.25rem' }}>Prices may vary by branch.</p>
            <button className="primary big" onClick={onLock}>Lock &amp; show to cashier</button>
            <button className="link" onClick={onSplit}>Split bill</button>
          </>
        )}
      </div>
    </main>
  )
}
