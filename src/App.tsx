import { useEffect, useState } from 'react'
import { loadOrder, newOrder, saveOrder } from './lib/storage'
import type { Order, OrderLine } from './lib/types'
import { getStore, STORES } from './stores'
import { CashierCard } from './screens/CashierCard'
import { DrinkPicker } from './screens/DrinkPicker'
import { OrderList } from './screens/OrderList'
import { SplitBill } from './screens/SplitBill'

type Screen = { name: 'list' } | { name: 'pick'; editing?: OrderLine } | { name: 'card' } | { name: 'split' }

export default function App() {
  const [order, setOrder] = useState<Order | null>(() => loadOrder())
  const [screen, setScreen] = useState<Screen>(() =>
    loadOrder()?.locked ? { name: 'card' } : { name: 'list' },
  )

  useEffect(() => saveOrder(order), [order])

  if (!order) {
    return (
      <main className="home">
        <h1>OrderNamin</h1>
        <p className="tagline">Order for the barkada without saying a word.</p>
        <ol className="how">
          <li>Pass your phone around. Everyone taps in their own drink.</li>
          <li>Lock it and show the screen to the cashier.</li>
          <li>Copy who owes what into the group chat.</li>
        </ol>
        {STORES.map((s) => (
          <button key={s.id} className="primary big" onClick={() => setOrder(newOrder(s.id))}>
            Start an order · {s.name} menu
          </button>
        ))}
        <p className="fine">
          Works offline. Fan-made, not affiliated with any shop. Menu and prices may vary by branch.
        </p>
      </main>
    )
  }

  const menu = getStore(order.storeId)
  const update = (patch: Partial<Order>) => setOrder({ ...order, ...patch })

  const saveLine = (line: OrderLine) => {
    const exists = order.lines.some((l) => l.id === line.id)
    update({ lines: exists ? order.lines.map((l) => (l.id === line.id ? line : l)) : [...order.lines, line] })
    setScreen({ name: 'list' })
  }

  const finish = () => {
    if (confirm('Finish and clear this order?')) {
      setOrder(null)
      setScreen({ name: 'list' })
    }
  }

  switch (screen.name) {
    case 'pick':
      return (
        <DrinkPicker
          menu={menu}
          editing={screen.editing}
          knownNames={[...new Set(order.lines.map((l) => l.person))]}
          onSave={saveLine}
          onCancel={() => setScreen({ name: 'list' })}
        />
      )
    case 'card':
      return (
        <CashierCard
          lines={order.lines}
          onEdit={() => {
            update({ locked: false })
            setScreen({ name: 'list' })
          }}
          onSplit={() => setScreen({ name: 'split' })}
          onFinish={finish}
        />
      )
    case 'split':
      return (
        <SplitBill
          menu={menu}
          lines={order.lines}
          onBack={() => setScreen(order.locked ? { name: 'card' } : { name: 'list' })}
        />
      )
    default:
      return (
        <OrderList
          menu={menu}
          lines={order.lines}
          onAdd={() => setScreen({ name: 'pick' })}
          onEdit={(line) => setScreen({ name: 'pick', editing: line })}
          onDelete={(id) => update({ lines: order.lines.filter((l) => l.id !== id) })}
          onLock={() => {
            update({ locked: true })
            setScreen({ name: 'card' })
          }}
          onSplit={() => setScreen({ name: 'split' })}
          onCancel={() => {
            if (confirm('Cancel this order? All drinks will be removed.')) setOrder(null)
          }}
        />
      )
  }
}
