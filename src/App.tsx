import { useCallback, useEffect, useEffectEvent, useState } from 'react'
import { Toast } from './components/Toast'
import { playAdded } from './lib/sound'
import { loadOrder, newOrder, saveOrder } from './lib/storage'
import type { Order, OrderLine } from './lib/types'
import { getStore } from './stores'
import { CashierCard } from './screens/CashierCard'
import { DrinkPicker } from './screens/DrinkPicker'
import { Home } from './screens/Home'
import { OrderList } from './screens/OrderList'
// Split bill is switched off for now; src/screens/SplitBill.tsx is kept to bring it back.

type Screen = { name: 'home' } | { name: 'list' } | { name: 'pick'; editing?: OrderLine } | { name: 'card' }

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
  const [printedIds, setPrintedIds] = useState<string[]>([])
  const dismissToast = useCallback(() => setNotice(null), [])

  useEffect(() => {
    saveOrder(order)
  }, [order])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen.name])

  // The phone's back button (and swipe-back) steps back one screen instead of leaving the site.
  // While off the home screen there is one extra history entry; pressing back pops it and we
  // move back a screen ourselves. Leaving to home with the app's own buttons pops it quietly.
  const atHome = !order || screen.name === 'home'
  useEffect(() => {
    const guarded = history.state?.ordertaker === true
    if (!atHome && !guarded) history.pushState({ ordertaker: true }, '')
    if (atHome && guarded) history.back()
  }, [atHome, screen.name])

  /** What the phone's back button does on each screen: the same as that screen's own back/close button. */
  const onPhoneBack = useEffectEvent(() => {
    if (screen.name === 'pick') setScreen({ name: 'list' })
    else if (screen.name === 'card') {
      setOrder((o) => o && { ...o, locked: false })
      setScreen({ name: 'list' })
    } else if (screen.name === 'list') {
      setNotice(null)
      setPrintedIds([])
      setScreen({ name: 'home' })
    }
  })
  useEffect(() => {
    window.addEventListener('popstate', onPhoneBack)
    return () => window.removeEventListener('popstate', onPhoneBack)
  }, [])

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

  /** One edited line, or one or more new copies of the same drink. */
  const saveLines = (saved: OrderLine[]) => {
    const [line] = saved
    const exists = order.lines.some((l) => l.id === line.id)
    update({ lines: exists ? order.lines.map((l) => (l.id === line.id ? line : l)) : [...order.lines, ...saved] })
    setNotice({
      message: exists
        ? `Saved ${line.person}'s drink.`
        : saved.length > 1
          ? `Added ${saved.length} drinks for ${line.person}. Pass the phone!`
          : `Added ${line.person}'s drink. Pass the phone!`,
    })
    if (!exists) playAdded(saved.length)
    setPrintedIds(saved.map((l) => l.id))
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
          onSave={saveLines}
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
          onFinish={clearOrder}
        />
      )
    default:
      return (
        <>
          <OrderList
            menu={menu}
            lines={order.lines}
            createdAt={order.createdAt}
            printedIds={printedIds}
            onPrinted={() => setPrintedIds([])}
            onAdd={() => {
              setPrintedIds([])
              setScreen({ name: 'pick' })
            }}
            onEdit={(line) => {
              setPrintedIds([])
              setScreen({ name: 'pick', editing: line })
            }}
            onDelete={removeLine}
            onLock={() => {
              setNotice(null)
              update({ locked: true })
              setPrintedIds([])
              setScreen({ name: 'card' })
            }}
            onCancel={clearOrder}
            onHome={() => {
              setNotice(null)
              setPrintedIds([])
              setScreen({ name: 'home' })
            }}
          />
          {toast}
        </>
      )
  }
}
