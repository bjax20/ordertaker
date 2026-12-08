import { ConfirmButton } from '../components/ConfirmButton'
import { Icon } from '../components/Icon'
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
        <ConfirmButton className="link" confirmLabel="Tap again to discard" onConfirm={onCancel}>
          Discard
        </ConfirmButton>
      </header>

      {lines.length === 0 ? (
        <div className="empty">
          <p className="empty-title">No drinks yet</p>
          <p>Add yours first, then hand the phone to the next person.</p>
        </div>
      ) : (
        <>
        <p className="hint list-hint">Tap a drink to change it.</p>
        {bills.map((b) => (
          <section key={b.person} className="person" aria-label={b.person}>
            <h2>
              {b.person} <span className="muted">{peso(b.total)}</span>
            </h2>
            {b.lines.map((l) => (
              <div key={l.id} className="line">
                <button className="line-body" onClick={() => onEdit(l)} aria-label={`Edit ${l.person}'s ${l.drink}`}>
                  <span className="line-text">
                    <strong>
                      {menu.sizes[l.size]} · {l.drink}
                    </strong>
                    <span>
                      {sugarLabel(l.sugar)} · {iceLabel(l.ice)}
                      {l.toppings.length > 0 && ` · + ${l.toppings.join(', ')}`}
                    </span>
                    <span className="muted">{peso(linePrice(menu, l))}</span>
                  </span>
                </button>
                <button className="icon" aria-label={`Remove ${l.person}'s ${l.drink}`} onClick={() => onDelete(l.id)}>
                  <Icon name="close" size={18} />
                </button>
              </div>
            ))}
          </section>
        ))}
        </>
      )}

      <div className="actions">
        <button className="secondary big with-icon" onClick={onAdd}>
          <Icon name="plus" size={18} /> Add a drink
        </button>
        {lines.length > 0 && (
          <>
            <div className="total">
              <span>
                {lines.length} drink{lines.length === 1 ? '' : 's'}
              </span>
              <span>{peso(total)}</span>
            </div>
            <p className="fine">Prices may vary by branch.</p>
            <button className="primary big" onClick={onLock}>
              Lock &amp; show to cashier
            </button>
            <button className="link center" onClick={onSplit}>
              Split bill
            </button>
          </>
        )}
      </div>
    </main>
  )
}
