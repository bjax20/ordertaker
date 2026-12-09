import { useCallback, useEffect, useState } from 'react'
import { Toast } from './components/Toast'
import { loadOrder, newOrder, saveOrder } from './lib/storage'
import type { Order, OrderLine } from './lib/types'
import { getStore } from './stores'
import { CashierCard } from './screens/CashierCard'
import { DrinkPicker } from './screens/DrinkPicker'
import { Home } from './screens/Home'
import { OrderList } from './screens/OrderList'
import { SplitBill } from './screens/SplitBill'

type Screen = { name: 'home' } | { name: 'list' } | { name: 'pick'; editing?: OrderLine } | { name: 'card' } | { name: 'split' }

/** A short confirmation at the bottom; carries the removed drink when it can be undone. */
interface Notice {
  message: string
  removed?: { line: OrderLine; index: number }
}

export default function App() {
  const [order, setOrder] = useState<Order | null>(() => loadOrder())
  // Open on the home screen, except mid-checkout: a locked order goes straight back to the cashier card.
  const [screen, setScreen] = useState<Screen>(() => (loadOrder()?.locked ? { name: 'card' } : { name: 'home' }))
  const [notice, setNotice] = useState<Notice | null>(null)
  // The line that should "print" onto the receipt next time the list shows.
  const [printedId, setPrintedId] = useState<string | undefined>()
  const dismissToast = useCallback(() => setNotice(null), [])

  useEffect(() => {
    saveOrder(order)
  }, [order])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen.name])

  if (!order || screen.name === 'home') {
    return (
      <Home
        order={order}
        onStart={(storeId) => {
          setNotice(null)
          setOrder(newOrder(storeId))
          setScreen({ name: 'list' })
        }}
        onResume={() => setScreen(order?.locked ? { name: 'card' } : { name: 'list' })}
      />
    )
  }

  const menu = getStore(order.storeId)
  const update = (patch: Partial<Order>) => setOrder({ ...order, ...patch })

  const saveLine = (line: OrderLine) => {
    const exists = order.lines.some((l) => l.id === line.id)
    update({ lines: exists ? order.lines.map((l) => (l.id === line.id ? line : l)) : [...order.lines, line] })
    setNotice({
      message: exists ? `Saved ${line.person}'s drink.` : `Added ${line.person}'s drink. Pass the phone!`,
    })
    setPrintedId(line.id)
    setScreen({ name: 'list' })
  }

  const removeLine = (id: string) => {
    const index = order.lines.findIndex((l) => l.id === id)
    if (index < 0) return
    const line = order.lines[index]
    setNotice({ message: `Removed ${line.person}'s ${line.drink}`, removed: { line, index } })
    update({ lines: order.lines.filter((l) => l.id !== id) })
  }

  const undoRemove = () => {
    const removed = notice?.removed
    if (!removed) return
    const lines = [...order.lines]
    lines.splice(removed.index, 0, removed.line)
    update({ lines })
    setNotice(null)
  }

  const clearOrder = () => {
    setOrder(null)
    setNotice(null)
    setScreen({ name: 'home' })
  }

  const toast = notice && (
    <Toast
      message={notice.message}
      tone={notice.removed ? 'danger' : 'success'}
      actionLabel={notice.removed ? 'Undo' : undefined}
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
            createdAt={order.createdAt}
            printedId={printedId}
            onPrinted={() => setPrintedId(undefined)}
            onAdd={() => {
              setPrintedId(undefined)
              setScreen({ name: 'pick' })
            }}
            onEdit={(line) => {
              setPrintedId(undefined)
              setScreen({ name: 'pick', editing: line })
            }}
            onDelete={removeLine}
            onLock={() => {
              setNotice(null)
              update({ locked: true })
              setPrintedId(undefined)
              setScreen({ name: 'card' })
            }}
            onCancel={clearOrder}
            onHome={() => {
              setNotice(null)
              setPrintedId(undefined)
              setScreen({ name: 'home' })
            }}
          />
          {toast}
        </>
      )
  }
}
