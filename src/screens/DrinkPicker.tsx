import { useEffect, useRef, useState } from 'react'
import { IceCup } from '../components/CupIcon'
import { SugarSlider } from '../components/SugarSlider'
import { Icon } from '../components/Icon'
import { newId } from '../lib/id'
import {
  allowedIce,
  availableSizes,
  findItem,
  iceLabel,
  isTrending,
  linePrice,
  MAX_TOPPINGS,
  peso,
  trendingPrice,
  trendTier,
} from '../lib/order'
import type { OrderLine, SizeCode, StoreMenu, TrendingOrder } from '../lib/types'

interface Props {
  menu: StoreMenu
  editing?: OrderLine
  onSave: (line: OrderLine) => void
  onCancel: () => void
}

type Field = 'name' | 'drink' | 'size' | 'sugar' | 'ice'
const FIELDS: Field[] = ['name', 'drink', 'size', 'sugar', 'ice']

export function DrinkPicker({ menu, editing, onSave, onCancel }: Props) {
  const [person, setPerson] = useState(editing?.person ?? '')
  const [category, setCategory] = useState(editing?.category ?? menu.categories[0].name)
  const [tab, setTab] = useState(category)
  const [drink, setDrink] = useState<string | null>(editing?.drink ?? null)
  const [size, setSize] = useState<SizeCode | null>(editing?.size ?? null)
  const [sugar, setSugar] = useState<number | null>(editing?.sugar ?? null)
  const [ice, setIce] = useState<string | null>(editing?.ice ?? null)
  const [toppings, setToppings] = useState<string[]>(editing?.toppings ?? [])
  const [whitePearl, setWhitePearl] = useState(editing?.whitePearl ?? false)
  const nameRef = useRef<HTMLInputElement>(null)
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
    if (!findItem(menu, cat, name)!.pearl) setWhitePearl(false)
  }

  /** One tap fills in the whole trending order; only the name is left to type. */
  const applyTrending = (t: TrendingOrder) => {
    setCategory(t.category)
    setTab(t.category)
    setDrink(t.drink)
    setSize(t.size)
    setSugar(t.sugar)
    setIce(t.ice)
    setToppings(t.toppings)
    setWhitePearl(!!t.whitePearl)
    if (!person.trim()) nameRef.current?.focus()
  }

  /** Back to a blank drink (the name stays), e.g. after tapping a selected trending card again. */
  const clearDrink = () => {
    setDrink(null)
    setSize(null)
    setSugar(null)
    setIce(null)
    setToppings([])
    setWhitePearl(false)
  }

  const matchesTrending = (t: TrendingOrder) =>
    t.category === category &&
    t.drink === drink &&
    t.size === size &&
    t.sugar === sugar &&
    t.ice === ice &&
    !!t.whitePearl === whitePearl &&
    [...t.toppings].sort().join() === [...toppings].sort().join()

  const toggleTopping = (t: string) =>
    setToppings((cur) =>
      cur.includes(t) ? cur.filter((x) => x !== t) : cur.length < MAX_TOPPINGS ? [...cur, t] : cur,
    )

  const filled: Record<Field, boolean> = {
    name: !!person.trim(),
    drink: !!drink,
    size: !!size,
    sugar: sugar !== null,
    ice: !!ice,
  }
  const missing = FIELDS.filter((f) => !filled[f])
  // Every required choice must be made before the button works; the step checks show what's left.
  const ready = missing.length === 0

  const submit = () => {
    if (!ready) return
    onSave({
      id: editing?.id ?? newId(),
      person: person.trim(),
      category,
      drink: drink!,
      size: size!,
      sugar: sugar!,
      ice: ice!,
      toppings,
      ...(whitePearl && item?.pearl ? { whitePearl: true } : {}),
    })
  }

  const price = item && size ? linePrice(menu, { category, drink: drink!, size, toppings } as OrderLine) : null


  /** Numbered step marker that turns into a check once the field is filled. */
  const step = (field: Field) => {
    const done = !missing.includes(field)
    return (
      <span className={`step-dot ${done ? 'done' : ''}`} aria-hidden="true">
        {done ? <Icon name="check" size={14} /> : FIELDS.indexOf(field) + 1}
      </span>
    )
  }

  const label = (field: Field, children: string, chosen?: string) => (
    <h2 id={`h-${field}`}>
      {step(field)}
      {children}
      {chosen && <span className="muted">{chosen}</span>}
    </h2>
  )

  /** Short names under the ice cups; the full name shows in the heading once chosen. */
  const ICE_SHORT: Record<string, string> = { 'More Ice': 'More', Normal: 'Normal', 'Less Ice': 'Less', 'No Ice': 'None' }
  const sugarName = menu.sugar_levels.find((l) => l.percent === sugar)?.name

  return (
    <main className="screen picker">
      <header className="bar">
        <button className="round" onClick={onCancel} aria-label="Cancel">
          <Icon name="close" size={20} />
        </button>
        <span className="bar-title">{menu.name}</span>
        <span className="round-spacer" />
      </header>

      <div className="title-block">
        <h1 className="display-3">
          {editing ? (
            'Change it up.'
          ) : (
            'What are you having?'
          )}
        </h1>
      </div>

      {!editing && menu.trending && (
        <section className="card-box field" aria-labelledby="h-trending">
          <h2 id="h-trending">
            <span className="tag">{menu.trending.source}</span>
            Recommended
          </h2>
          <div className="trends">
            {menu.trending.orders.map((t) => {
              const on = matchesTrending(t)
              const tier = trendTier(t.videos)
              return (
                <button key={t.drink} className={`trend ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => (on ? clearDrink() : applyTrending(t))}>
                  <span className={`tier tier-${tier.split(' ')[0].toLowerCase()}`}>{tier}</span>
                  <strong>{t.drink}</strong>
                  <span className="trend-opts">
                    {menu.sizes[t.size]} · {t.sugar}% · {iceLabel(t.ice)}
                  </span>
                  <span className="trend-opts">
                    {[...t.toppings.map((x) => `+ ${x}`), ...(t.whitePearl ? ['White pearl'] : [])].join(' · ')}
                  </span>
                  <span className="trend-foot">
                    <span className="mono">{peso(trendingPrice(menu, t))}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </section>
      )}

      <section className="card-box field">
        <h2 id="h-name">
          {step('name')}
          <label htmlFor="person">Your name</label>
        </h2>
        <input
          ref={nameRef}
          id="person"
          value={person}
          onChange={(e) => setPerson(e.target.value)}
          placeholder="e.g. Ana"
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="done"
          maxLength={24}
        />
      </section>

      <section className="card-box field">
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
                  <span className="drink-foot">
                    <span className="muted num">{availableSizes(it).map((s) => peso(it[s]!)).join(' / ')}</span>
                    {isTrending(menu, tab, it.name) && <span className="tag">{menu.trending!.source}</span>}
                  </span>
                </button>
              )
            })}
        </div>
      </section>

      <section className="card-box field">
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

      {item?.pearl && (
        <section className="card-box field">
          <h2 id="h-pearl">
            <span className="step-dot done" aria-hidden="true">
              <Icon name="check" size={14} />
            </span>
            Pearls it comes with <span className="muted">Free swap</span>
          </h2>
          <div className="seg" role="group" aria-labelledby="h-pearl">
            <button className={!whitePearl ? 'on' : ''} aria-pressed={!whitePearl} onClick={() => setWhitePearl(false)}>
              Black pearl
            </button>
            <button className={whitePearl ? 'on' : ''} aria-pressed={whitePearl} onClick={() => setWhitePearl(true)}>
              White pearl
            </button>
          </div>
        </section>
      )}

      <section className="card-box field">
        {label('sugar', 'Sugar', sugarName)}
        <SugarSlider
          levels={[...menu.sugar_levels].sort((a, b) => a.percent - b.percent)}
          value={sugar}
          onChange={setSugar}
          labelledBy="h-sugar"
        />
      </section>

      <section className="card-box field">
        {label('ice', 'Ice', ice ? iceLabel(ice) : undefined)}
        <div className="cups" role="group" aria-labelledby="h-ice">
          {menu.ice_levels.map((l) => (
            <button
              key={l}
              className={ice === l ? 'on' : ''}
              aria-pressed={ice === l}
              aria-label={iceLabel(l)}
              disabled={!ices.includes(l)}
              onClick={() => setIce(l)}
            >
              <IceCup level={l} />
              <span>{ICE_SHORT[l] ?? l}</span>
            </button>
          ))}
        </div>
        {blockedIce.length > 0 && (
          <p className="hint">
            {category} can't be served {blockedIce.map((i) => i.toLowerCase()).join(' or ')}.
          </p>
        )}
      </section>

      <section className="card-box field">
        <h2>
          <span className="step-dot optional" aria-hidden="true">
            <Icon name="plus" size={14} />
          </span>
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

      <footer className="dock">
        <div className="dock-inner">
          <button className="pill primary grow" onClick={submit} disabled={!ready}>
            {editing ? 'Save drink' : 'Add to order'}
            {price !== null && <span className="price-tag num">{peso(price)}</span>}
          </button>
        </div>
      </footer>
    </main>
  )
}
