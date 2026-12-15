import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import { Toast } from './components/Toast'
import { playAdded } from './lib/sound'
import { forWhom, isCoffeeLine, isCoffeeMenu, ME, whose } from './lib/order'
import { loadNames, loadOrder, newOrder, rememberName, saveOrder } from './lib/storage'
import type { Order, OrderLine } from './lib/types'
import { getStore } from './stores'
import { About } from './screens/About'
import { CashierCard } from './screens/CashierCard'
import { CoffeePicker } from './screens/CoffeePicker'
import { DrinkPicker } from './screens/DrinkPicker'
import { Home } from './screens/Home'
import { OrderList } from './screens/OrderList'
// Split bill is switched off for now; src/screens/SplitBill.tsx is kept to bring it back.

/** The browser tab title for each screen; screen readers read it too. */
const TITLES: Record<Screen['name'], string> = {
  home: 'ordertaker — group drink orders',
  about: 'feedback · ordertaker',
  list: 'your order · ordertaker',
  pick: 'pick a drink · ordertaker',
  card: 'show the cashier · ordertaker',
}

/** If the toast leaves while it has focus, focus goes to the receipt's "add a drink" line instead of being lost. */
const focusAddLine = () => document.querySelector<HTMLElement>('.r-add')?.focus({ preventScroll: true })

type Screen = { name: 'home' } | { name: 'about' } | { name: 'list' } | { name: 'pick'; editing?: OrderLine } | { name: 'card' }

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
  // A new screen starts at the top, and focus moves to its main heading, so a screen reader says
  // where you are instead of going quiet (the button that was focused is gone).
  const shownScreen = useRef(screen.name)
  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = TITLES[screen.name]
    if (shownScreen.current === screen.name) return
    shownScreen.current = screen.name
    const heading = document.querySelector<HTMLElement>('main h1')
    if (heading) {
      heading.tabIndex = -1
      heading.focus({ preventScroll: true })
    }
  }, [screen.name])

  // The phone's back button (and swipe-back) steps back one screen instead of leaving the site.
  // While off the home screen there is one extra history entry; pressing back pops it and we
  // move back a screen ourselves. Leaving to home with the app's own buttons pops it quietly.
  const atHome = screen.name === 'home' || (!order && screen.name !== 'about')
  useEffect(() => {
    const guarded = history.state?.ordertaker === true
    if (!atHome && !guarded) history.pushState({ ordertaker: true }, '')
    if (atHome && guarded) history.back()
  }, [atHome, screen.name])

  /** What the phone's back button does on each screen: the same as that screen's own back/close button. */
  const onPhoneBack = useEffectEvent(() => {
    if (screen.name === 'about') setScreen({ name: 'home' })
    else if (screen.name === 'pick') setScreen({ name: 'list' })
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

  if (screen.name === 'about') return <About onBack={() => setScreen({ name: 'home' })} />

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
        onAbout={() => setScreen({ name: 'about' })}
      />
    )
  }

  const menu = getStore(order.storeId)
  const update = (patch: Partial<Order>) => setOrder({ ...order, ...patch })
  // One-tap names: who's on this order first, then names used before (any case counts once).
  const names = [...order.lines.map((l) => l.person), ...loadNames()].filter(
    (n, i, all) => n !== ME && all.findIndex((x) => x.toLowerCase() === n.toLowerCase()) === i,
  )

  /** One edited line, or one or more new copies of the same drink. */
  const saveLines = (saved: OrderLine[]) => {
    const [line] = saved
    const exists = order.lines.some((l) => l.id === line.id)
    if (line.person !== ME) rememberName(line.person)
    update({ lines: exists ? order.lines.map((l) => (l.id === line.id ? line : l)) : [...order.lines, ...saved] })
    setNotice({
      message: exists
        ? `Saved ${whose(line.person)} drink.`
        : saved.length > 1
          ? `Added ${saved.length} drinks for ${forWhom(line.person)}.`
          : `Added ${whose(line.person)} drink.`,
    })
    if (!exists) playAdded(saved.length)
    setPrintedIds(saved.map((l) => l.id))
    setScreen({ name: 'list' })
  }

  const removeLine = (id: string) => {
    const index = order.lines.findIndex((l) => l.id === id)
    if (index < 0) return
    const line = order.lines[index]
    setNotice({ message: `Removed ${whose(line.person)} ${line.drink}`, removed: { line, index } })
    update({ lines: order.lines.filter((l) => l.id !== id) })
  }

  const undoRemove = () => {
    const removed = notice?.removed
    if (!removed) return
    const lines = [...order.lines]
    lines.splice(removed.index, 0, removed.line)
    update({ lines })
    setNotice(null)
    // Focus was on Undo, which is going away: put it on the drink that came back.
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>(`[data-line-id="${removed.line.id}"]`)?.focus({ preventScroll: true }),
    )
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
      onLeaveFocus={focusAddLine}
    />
  )

  switch (screen.name) {
    case 'pick':
      if (isCoffeeMenu(menu)) {
        return (
          <CoffeePicker
            menu={menu}
            editing={screen.editing && isCoffeeLine(screen.editing) ? screen.editing : undefined}
            names={names}
            onSave={saveLines}
            onCancel={() => setScreen({ name: 'list' })}
          />
        )
      }
      return (
        <DrinkPicker
          menu={menu}
          editing={screen.editing && !isCoffeeLine(screen.editing) ? screen.editing : undefined}
          names={names}
          onSave={saveLines}
          onCancel={() => setScreen({ name: 'list' })}
        />
      )
    case 'card':
      return (
        <CashierCard
          menu={menu}
          lines={order.lines}
          dining={order.dining}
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
            dining={order.dining}
            onDining={(dining) => update({ dining })}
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
