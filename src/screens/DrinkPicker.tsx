import { useState } from 'react'
import {
  allowedIce,
  availableSizes,
  findItem,
  iceLabel,
  linePrice,
  MAX_TOPPINGS,
  peso,
} from '../lib/order'
import type { OrderLine, SizeCode, StoreMenu } from '../lib/types'

interface Props {
  menu: StoreMenu
  editing?: OrderLine
  knownNames: string[]
  onSave: (line: OrderLine) => void
  onCancel: () => void
}

export function DrinkPicker({ menu, editing, knownNames, onSave, onCancel }: Props) {
  const [person, setPerson] = useState(editing?.person ?? '')
  const [category, setCategory] = useState(editing?.category ?? menu.categories[0].name)
  const [tab, setTab] = useState(category)
  const [drink, setDrink] = useState<string | null>(editing?.drink ?? null)
  const [size, setSize] = useState<SizeCode | null>(editing?.size ?? null)
  const [sugar, setSugar] = useState<number | null>(editing?.sugar ?? null)
  const [ice, setIce] = useState<string | null>(editing?.ice ?? null)
  const [toppings, setToppings] = useState<string[]>(editing?.toppings ?? [])

  const item = drink ? findItem(menu, category, drink) : undefined
  const sizes = item ? availableSizes(item) : []
  const ices = allowedIce(menu, category)

  const pickDrink = (cat: string, name: string) => {
    const it = findItem(menu, cat, name)!
    const s = availableSizes(it)
    setCategory(cat)
    setDrink(name)
    // Only one size offered: pick it for them. Otherwise force a deliberate choice.
    setSize(s.length === 1 ? s[0] : size && s.includes(size) ? size : null)
    if (ice && !allowedIce(menu, cat).includes(ice)) setIce(null)
  }

  const toggleTopping = (t: string) =>
    setToppings((cur) =>
      cur.includes(t) ? cur.filter((x) => x !== t) : cur.length < MAX_TOPPINGS ? [...cur, t] : cur,
    )

  const ready = person.trim() && drink && size && sugar !== null && ice
  const draft: OrderLine | null = ready
    ? {
        id: editing?.id ?? crypto.randomUUID(),
        person: person.trim(),
        category,
        drink: drink!,
        size: size!,
        sugar: sugar!,
        ice: ice!,
        toppings,
      }
    : null

  const missing = [
    !person.trim() && 'name',
    !drink && 'drink',
    !size && 'size',
    sugar === null && 'sugar',
    !ice && 'ice',
  ].filter(Boolean)

  return (
    <main className="picker">
      <header className="bar">
        <h1>{editing ? 'Edit drink' : 'Add your drink'}</h1>
        <button className="link" onClick={onCancel}>Cancel</button>
      </header>

      <section>
        <h2>Your name</h2>
        <input
          value={person}
          onChange={(e) => setPerson(e.target.value)}
          placeholder="e.g. Ana"
          autoComplete="off"
          maxLength={24}
        />
        {knownNames.length > 0 && (
          <div className="chips">
            {knownNames.map((n) => (
              <button key={n} className={`chip ${n === person ? 'on' : ''}`} onClick={() => setPerson(n)}>
                {n}
              </button>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2>Drink</h2>
        <div className="tabs" role="tablist">
          {menu.categories.map((c) => (
            <button
              key={c.name}
              role="tab"
              aria-selected={c.name === tab}
              className={`tab ${c.name === tab ? 'on' : ''}`}
              onClick={() => setTab(c.name)}
            >
              {c.name}
            </button>
          ))}
        </div>
        <div className="drinks">
          {menu.categories
            .find((c) => c.name === tab)!
            .items.map((it) => (
              <button
                key={it.name}
                className={`drink ${it.name === drink && tab === category ? 'on' : ''}`}
                onClick={() => pickDrink(tab, it.name)}
              >
                {it.name}
                <span className="muted">
                  {availableSizes(it).map((s) => peso(it[s]!)).join(' / ')}
                </span>
              </button>
            ))}
        </div>
      </section>

      <section>
        <h2>Size</h2>
        <div className="seg">
          {(['REG', 'LRG'] as const).map((s) => (
            <button
              key={s}
              className={size === s ? 'on' : ''}
              disabled={!item || !sizes.includes(s)}
              onClick={() => setSize(s)}
            >
              {menu.sizes[s]}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2>Sugar</h2>
        <div className="seg wrap">
          {menu.sugar_levels.map((l) => (
            <button key={l.percent} className={sugar === l.percent ? 'on' : ''} onClick={() => setSugar(l.percent)}>
              {l.percent}%<small>{l.name}</small>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2>Ice</h2>
        <div className="seg wrap">
          {menu.ice_levels.map((l) => (
            <button key={l} className={ice === l ? 'on' : ''} disabled={!ices.includes(l)} onClick={() => setIce(l)}>
              {iceLabel(l)}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2>
          Toppings <span className="muted">optional · up to {MAX_TOPPINGS}</span>
        </h2>
        <div className="chips">
          {menu.toppings.map((t) => {
            const on = toppings.includes(t.name)
            return (
              <button
                key={t.name}
                className={`chip ${on ? 'on' : ''}`}
                disabled={!on && toppings.length >= MAX_TOPPINGS}
                onClick={() => toggleTopping(t.name)}
              >
                {t.name} <span className="muted">+{peso(t.price)}</span>
              </button>
            )
          })}
        </div>
      </section>

      <footer className="done">
        <button className="primary big" disabled={!draft} onClick={() => draft && onSave(draft)}>
          {draft ? `Done · ${peso(linePrice(menu, draft))}` : `Pick ${missing.join(', ')}`}
        </button>
      </footer>
    </main>
  )
}
