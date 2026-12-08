import { useEffect, useRef, useState } from 'react'
import { Icon } from '../components/Icon'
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

type Field = 'name' | 'drink' | 'size' | 'sugar' | 'ice'

export function DrinkPicker({ menu, editing, knownNames, onSave, onCancel }: Props) {
  const [person, setPerson] = useState(editing?.person ?? '')
  const [category, setCategory] = useState(editing?.category ?? menu.categories[0].name)
  const [tab, setTab] = useState(category)
  const [drink, setDrink] = useState<string | null>(editing?.drink ?? null)
  const [size, setSize] = useState<SizeCode | null>(editing?.size ?? null)
  const [sugar, setSugar] = useState<number | null>(editing?.sugar ?? null)
  const [ice, setIce] = useState<string | null>(editing?.ice ?? null)
  const [toppings, setToppings] = useState<string[]>(editing?.toppings ?? [])
  const [attempted, setAttempted] = useState(false)
  const refs = useRef<Partial<Record<Field, HTMLElement | null>>>({})
  const tabsRef = useRef<HTMLDivElement>(null)

  // Keep the active category tab visible inside the horizontal strip (without moving the page).
  useEffect(() => {
    const strip = tabsRef.current
    const active = strip?.querySelector<HTMLElement>('.tab.on')
    if (!strip || !active) return
    const left = active.offsetLeft - strip.offsetLeft
    if (left < strip.scrollLeft || left + active.offsetWidth > strip.scrollLeft + strip.clientWidth) {
      strip.scrollTo({ left: Math.max(0, left - 20), behavior: 'smooth' })
    }
  }, [tab])

  const item = drink ? findItem(menu, category, drink) : undefined
  const sizes = item ? availableSizes(item) : []
  const ices = allowedIce(menu, category)
  const blockedIce = menu.ice_levels.filter((i) => !ices.includes(i))

  const pickDrink = (cat: string, name: string) => {
    const s = availableSizes(findItem(menu, cat, name)!)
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

  const missing: Field[] = []
  if (!person.trim()) missing.push('name')
  if (!drink) missing.push('drink')
  if (!size) missing.push('size')
  if (sugar === null) missing.push('sugar')
  if (!ice) missing.push('ice')
  const needs = (f: Field) => attempted && missing.includes(f)

  const submit = () => {
    if (missing.length) {
      setAttempted(true)
      refs.current[missing[0]]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    onSave({
      id: editing?.id ?? crypto.randomUUID(),
      person: person.trim(),
      category,
      drink: drink!,
      size: size!,
      sugar: sugar!,
      ice: ice!,
      toppings,
    })
  }

  const price = item && size ? linePrice(menu, { category, drink: drink!, size, toppings } as OrderLine) : null

  const label = (field: Field, children: string) => (
    <h2 id={`h-${field}`}>
      {children}
      {needs(field) && <span className="need">Choose one</span>}
    </h2>
  )

  return (
    <main className="picker">
      <header className="bar">
        <h1>{editing ? 'Edit drink' : 'Add your drink'}</h1>
        <button className="link" onClick={onCancel}>
          Cancel
        </button>
      </header>

      <section ref={(el) => void (refs.current.name = el)} className={needs('name') ? 'missing' : ''}>
        <h2 id="h-name">
          <label htmlFor="person">Your name</label>
          {needs('name') && <span className="need">Required</span>}
        </h2>
        <input
          id="person"
          value={person}
          onChange={(e) => setPerson(e.target.value)}
          placeholder="e.g. Ana"
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="done"
          maxLength={24}
        />
        {knownNames.length > 0 && (
          <div className="chips" role="group" aria-label="Already in this order">
            {knownNames.map((n) => (
              <button key={n} className={`chip ${n === person ? 'on' : ''}`} aria-pressed={n === person} onClick={() => setPerson(n)}>
                {n}
              </button>
            ))}
          </div>
        )}
      </section>

      <section ref={(el) => void (refs.current.drink = el)} className={needs('drink') ? 'missing' : ''}>
        {label('drink', 'Drink')}
        <div className="tabs-wrap">
          <div className="tabs" ref={tabsRef} role="tablist" aria-label="Menu category">
            {menu.categories.map((c) => (
              <button
                key={c.name}
                role="tab"
                aria-selected={c.name === tab}
                className={`tab ${c.name === tab ? 'on' : ''}`}
                onClick={() => setTab(c.name)}
              >
                {c.name}
                {drink && c.name === category && c.name !== tab && <span className="dot" aria-label="(selected)" />}
              </button>
            ))}
          </div>
        </div>
        <div className="drinks" role="tabpanel">
          {menu.categories
            .find((c) => c.name === tab)!
            .items.map((it) => {
              const on = it.name === drink && tab === category
              return (
                <button key={it.name} className={`drink ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => pickDrink(tab, it.name)}>
                  <span>{it.name}</span>
                  <span className="muted">{availableSizes(it).map((s) => peso(it[s]!)).join(' / ')}</span>
                </button>
              )
            })}
        </div>
      </section>

      <section ref={(el) => void (refs.current.size = el)} className={needs('size') ? 'missing' : ''}>
        {label('size', 'Size')}
        <div className="seg" role="group" aria-labelledby="h-size">
          {(['REG', 'LRG'] as const).map((s) => (
            <button key={s} className={size === s ? 'on' : ''} aria-pressed={size === s} disabled={!item || !sizes.includes(s)} onClick={() => setSize(s)}>
              {menu.sizes[s]}
              {item && item[s] !== null && <small>{peso(item[s]!)}</small>}
            </button>
          ))}
        </div>
        {!item && <p className="hint">Pick a drink first.</p>}
        {item && sizes.length === 1 && <p className="hint">{drink} only comes in {menu.sizes[sizes[0]]}.</p>}
      </section>

      <section ref={(el) => void (refs.current.sugar = el)} className={needs('sugar') ? 'missing' : ''}>
        {label('sugar', 'Sugar')}
        <div className="seg three" role="group" aria-labelledby="h-sugar">
          {menu.sugar_levels.map((l) => (
            <button key={l.percent} className={sugar === l.percent ? 'on' : ''} aria-pressed={sugar === l.percent} onClick={() => setSugar(l.percent)}>
              {l.percent}%<small>{l.name}</small>
            </button>
          ))}
        </div>
      </section>

      <section ref={(el) => void (refs.current.ice = el)} className={needs('ice') ? 'missing' : ''}>
        {label('ice', 'Ice')}
        <div className="seg three" role="group" aria-labelledby="h-ice">
          {menu.ice_levels.map((l) => (
            <button key={l} className={ice === l ? 'on' : ''} aria-pressed={ice === l} disabled={!ices.includes(l)} onClick={() => setIce(l)}>
              {iceLabel(l)}
            </button>
          ))}
        </div>
        {blockedIce.length > 0 && (
          <p className="hint">
            {category} can't be served {blockedIce.map((i) => i.toLowerCase()).join(' or ')}.
          </p>
        )}
      </section>

      <section>
        <h2>
          Toppings <span className="muted">Optional · up to {MAX_TOPPINGS}</span>
        </h2>
        <div className="chips" role="group" aria-label="Toppings">
          {menu.toppings.map((t) => {
            const on = toppings.includes(t.name)
            return (
              <button
                key={t.name}
                className={`chip ${on ? 'on' : ''}`}
                aria-pressed={on}
                disabled={!on && toppings.length >= MAX_TOPPINGS}
                onClick={() => toggleTopping(t.name)}
              >
                {on && <Icon name="check" size={16} />}
                {t.name} <span className="muted">+{peso(t.price)}</span>
              </button>
            )
          })}
        </div>
      </section>

      <footer className="done">
        <div className="done-inner">
          {missing.length > 0 ? (
            <button className="primary big pending" onClick={submit}>
              Still need: {missing.join(', ')}
            </button>
          ) : (
            <button className="primary big" onClick={submit}>
              {editing ? 'Save' : 'Add to order'}
              {price !== null && <span className="price">{peso(price)}</span>}
            </button>
          )}
        </div>
      </footer>
    </main>
  )
}
