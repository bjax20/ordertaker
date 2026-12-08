import { useCallback, useEffect, useState } from 'react'
import { Toast } from './components/Toast'
import { loadOrder, newOrder, saveOrder } from './lib/storage'
import type { Order, OrderLine } from './lib/types'
import { getStore, STORES } from './stores'
import { CashierCard } from './screens/CashierCard'
import { DrinkPicker } from './screens/DrinkPicker'
import { OrderList } from './screens/OrderList'
import { SplitBill } from './screens/SplitBill'

type Screen = { name: 'list' } | { name: 'pick'; editing?: OrderLine } | { name: 'card' } | { name: 'split' }

interface Removed {
  line: OrderLine
  index: number
}

export default function App() {
  const [order, setOrder] = useState<Order | null>(() => loadOrder())
  const [screen, setScreen] = useState<Screen>(() =>
    loadOrder()?.locked ? { name: 'card' } : { name: 'list' },
  )
  const [removed, setRemoved] = useState<Removed | null>(null)
  const dismissToast = useCallback(() => setRemoved(null), [])

  useEffect(() => {
    saveOrder(order)
  }, [order])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen.name])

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

  const removeLine = (id: string) => {
    const index = order.lines.findIndex((l) => l.id === id)
    if (index < 0) return
    setRemoved({ line: order.lines[index], index })
    update({ lines: order.lines.filter((l) => l.id !== id) })
  }

  const undoRemove = () => {
    if (!removed) return
    const lines = [...order.lines]
    lines.splice(removed.index, 0, removed.line)
    update({ lines })
    setRemoved(null)
  }

  const clearOrder = () => {
    setOrder(null)
    setRemoved(null)
    setScreen({ name: 'list' })
  }

  const toast = removed && (
    <Toast
      message={`Removed ${removed.line.person}'s ${removed.line.drink}`}
      actionLabel="Undo"
      onAction={undoRemove}
      onDismiss={dismissToast}
    />
  )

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
          onFinish={clearOrder}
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
        <>
          <OrderList
            menu={menu}
            lines={order.lines}
            onAdd={() => setScreen({ name: 'pick' })}
            onEdit={(line) => setScreen({ name: 'pick', editing: line })}
            onDelete={removeLine}
            onLock={() => {
              setRemoved(null)
              update({ locked: true })
              setScreen({ name: 'card' })
            }}
            onSplit={() => setScreen({ name: 'split' })}
            onCancel={clearOrder}
          />
          {toast}
        </>
      )
  }
}
