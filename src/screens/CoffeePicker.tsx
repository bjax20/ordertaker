import { useEffect, useRef, useState } from 'react'
import { IceCup } from '../components/CupIcon'
import { Icon } from '../components/Icon'
import { SugarSlider } from '../components/SugarSlider'
import { coffeePrice, drinkTemps, extraGroups, findCoffee, keepExtras, noCoffee, pickPrice, setGroupChoice, sortExtras, toggleExtra } from '../lib/coffee'
import { newId } from '../lib/id'
import { playIce, playSugar } from '../lib/sound'
import { availability, availabilityHint, AVAILABILITY_TAG, peso, trendTier } from '../lib/order'
import type { CoffeeLine, CoffeeMenu, CoffeePick, CoffeeSize, ExtraGroup, Temp } from '../lib/types'

interface Props {
  menu: CoffeeMenu
  editing?: CoffeeLine
  /** One line when editing; when adding, one line per copy. */
  onSave: (lines: CoffeeLine[]) => void
  onCancel: () => void
}

type Field = 'name' | 'drink' | 'temp' | 'size'
const FIELDS: Field[] = ['name', 'drink', 'temp', 'size']
const MAX_QTY = 10
const TEMPS: Temp[] = ['Hot', 'Iced', 'Blended']

const NEEDS: Record<Field, string> = {
  name: 'Type a name for the cup',
  drink: 'Pick a drink',
  temp: 'Pick hot or iced',
  size: 'Pick a size',
}

/**
 * Sweetness, ice and heat use the milk tea shop's slider and cups, with Starbucks words.
 * option null is the usual way (no extra). Groups whose options aren't all listed here stay chips.
 */
const SWEETNESS = [
  { option: 'No syrup', label: 'None', name: 'No syrup', percent: 0 },
  { option: 'Less sweet', label: 'Less', name: 'Less sweet', percent: 50 },
  { option: null, label: 'Usual', name: 'As it comes', percent: 100 },
  { option: 'Extra sweet', label: 'Extra', name: 'Extra sweet', percent: 120 },
]
/** look: the milk tea ice level the cup picture and sound borrow. */
const CUPS: Record<string, { option: string | null; short: string; look: string; steam?: number }[]> = {
  Ice: [
    { option: 'Extra ice', short: 'Extra', look: 'More Ice' },
    { option: null, short: 'Usual', look: 'Normal' },
    { option: 'Light ice', short: 'Light', look: 'Less Ice' },
    { option: 'No ice', short: 'None', look: 'No Ice' },
  ],
  Heat: [
    { option: 'Warm, not too hot', short: 'Warm', look: 'Warm', steam: 1 },
    { option: null, short: 'Usual', look: 'Hot', steam: 2 },
    { option: 'Extra hot', short: 'Extra hot', look: 'Hot', steam: 3 },
  ],
}
const covers = (g: ExtraGroup, steps: { option: string | null }[]) =>
  g.options.every((o) => steps.some((s) => s.option === o))

export function CoffeePicker({ menu, editing, onSave, onCancel }: Props) {
  const [person, setPerson] = useState(editing?.person ?? '')
  const [category, setCategory] = useState(editing?.category ?? menu.categories[0].name)
  const [tab, setTab] = useState(category)
  const [drink, setDrink] = useState<string | null>(editing?.drink ?? null)
  const [variant, setVariant] = useState<string | null>(editing?.variant ?? null)
  const [temp, setTemp] = useState<Temp | null>(editing?.temp ?? null)
  const [size, setSize] = useState<CoffeeSize | null>(editing?.size ?? null)
  const [extras, setExtras] = useState<string[]>(editing?.extras ?? [])
  const [qty, setQty] = useState(1)
  const [nudges, setNudges] = useState(0)
  const nameRef = useRef<HTMLInputElement>(null)
  const tabsRef = useRef<HTMLDivElement>(null)
  const picksRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const strip = picksRef.current
    const card = strip?.querySelector<HTMLElement>('.trend.on, .trend.tweaked')
    if (strip && card) strip.scrollLeft = Math.max(0, card.offsetLeft - strip.offsetLeft - 20)
  }, [])

  useEffect(() => {
    const strip = tabsRef.current
    const active = strip?.querySelector<HTMLElement>('.tab.on')
    if (!strip || !active) return
    const left = active.offsetLeft - strip.offsetLeft
    if (left < strip.scrollLeft || left + active.offsetWidth > strip.scrollLeft + strip.clientWidth) {
      strip.scrollTo({ left: Math.max(0, left - 20), behavior: 'smooth' })
    }
  }, [tab])

  const item = drink ? findCoffee(menu, category, drink) : undefined
  const temps = drink ? drinkTemps(menu, category, drink) : []
  const groups = drink ? extraGroups(menu, category, drink, temp) : []
  const tabCategory = menu.categories.find((c) => c.name === tab)
  const pickedHere = drink && category === tab ? availability(menu, tab, drink) : undefined
  const availNote = pickedHere
    ? availabilityHint(pickedHere, drink!)
    : tabCategory?.availability && availabilityHint(tabCategory.availability, tabCategory.name)

  const pickDrink = (cat: string, name: string) => {
    const t = drinkTemps(menu, cat, name)
    // Only one way to have it: choose it for them. Otherwise keep their choice if it still fits.
    const nextTemp = t.length === 1 ? t[0] : temp && t.includes(temp) ? temp : null
    setCategory(cat)
    setDrink(name)
    if (name !== drink) setVariant(null)
    setTemp(nextTemp)
    setExtras((cur) => keepExtras(extraGroups(menu, cat, name, nextTemp), cur))
  }

  const pickTemp = (t: Temp) => {
    setTemp(t)
    if (drink) setExtras((cur) => keepExtras(extraGroups(menu, category, drink, t), cur))
  }

  const applyPick = (p: CoffeePick) => {
    setCategory(p.category)
    setTab(p.category)
    setDrink(p.drink)
    setVariant(p.variant ?? null)
    setTemp(p.temp)
    setSize(p.size)
    setExtras(p.extras)
    if (!person.trim()) nameRef.current?.focus()
  }

  const clearDrink = () => {
    setDrink(null)
    setVariant(null)
    setTemp(null)
    setSize(null)
    setExtras([])
  }

  const sameExtras = (a: string[], b: string[]) => [...a].sort().join() === [...b].sort().join()
  const matchesPick = (p: CoffeePick) =>
    p.category === category &&
    p.drink === drink &&
    (p.variant ?? null) === variant &&
    p.temp === temp &&
    p.size === size &&
    sameExtras(p.extras, extras)

  const filled: Record<Field, boolean> = {
    name: !!person.trim(),
    drink: !!drink && (!item?.variants || !!variant),
    temp: !!temp,
    size: !!size,
  }
  const missing = FIELDS.filter((f) => !filled[f])
  const ready = missing.length === 0

  const showMissing = () => {
    setNudges((n) => n + 1)
    const first = missing[0]
    if (first === 'name') nameRef.current?.focus({ preventScroll: true })
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document
      .getElementById(`h-${first}`)
      ?.closest('section')
      ?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' })
  }

  const flagged = (field: Field) => nudges > 0 && missing.includes(field)

  const submit = () => {
    if (!ready) return showMissing()
    const line = (id: string): CoffeeLine => ({
      kind: 'coffee',
      id,
      person: person.trim(),
      category,
      drink: drink!,
      ...(variant ? { variant } : {}),
      temp: temp!,
      size: size!,
      extras: sortExtras(menu, extras),
    })
    onSave(editing ? [line(editing.id)] : Array.from({ length: qty }, () => line(newId())))
  }

  const unitPrice = drink && size ? coffeePrice(menu, { category, drink, size }) : null
  const price = unitPrice === null ? null : unitPrice * (editing ? 1 : qty)

  const step = (field: Field) => {
    const done = !missing.includes(field)
    return (
      <span className={`step-dot ${done ? 'done' : flagged(field) ? 'needed' : ''}`} aria-hidden="true">
        {done ? <Icon name="check" size={14} /> : FIELDS.indexOf(field) + 1}
      </span>
    )
  }

  const hint = (field: Field) =>
    flagged(field) && (
      <p key={nudges} className="needs" role="alert">
        {field === 'drink' && drink && item?.variants ? 'Pick a flavor' : NEEDS[field]}
      </p>
    )

  const label = (field: Field, children: string, chosen?: string) => (
    <>
      <h2 id={`h-${field}`}>
        {step(field)}
        {children}
        {chosen && <span className="muted">{chosen}</span>}
      </h2>
      {hint(field)}
    </>
  )

  const sizeInfo = menu.sizes.find((s) => s.code === size)
  const anyPick = menu.picks?.orders.some(matchesPick) ?? false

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
        <h1 className="display-3">{editing ? 'Change it up.' : 'What are you having?'}</h1>
      </div>

      {menu.picks && (
        <section className="card-box field" aria-labelledby="h-picks">
          <h2 id="h-picks">
            <span className="tag">{menu.picks.source}</span>
            People's go-to orders
          </h2>
          <div className="trends" ref={picksRef}>
            {menu.picks.orders.map((p) => {
              const on = matchesPick(p)
              // Same drink with changes, unless the current drink is another pick of the same drink.
              const tweaked = !on && !anyPick && p.category === category && p.drink === drink
              const tier = trendTier(p.posts)
              const sizeName = menu.sizes.find((s) => s.code === p.size)?.name
              return (
                <button
                  key={`${p.drink}|${p.size}|${p.extras.join('+')}`}
                  className={`trend ${on ? 'on' : tweaked ? 'tweaked' : ''}`}
                  aria-pressed={on}
                  onClick={() => (on ? clearDrink() : applyPick(p))}
                >
                  <span className={`tier tier-${tier.split(' ')[0].toLowerCase()}`}>{tier}</span>
                  <strong>{p.drink}</strong>
                  <span className="trend-opts">
                    {sizeName} · {p.temp}
                  </span>
                  <span className="trend-opts">{p.extras.join(' · ')}</span>
                  <span className="trend-foot">
                    <span className="mono">{peso(pickPrice(menu, p))}</span>
                    {noCoffee(menu, p.category, p.drink) && <span className="tag tag-soft">No coffee</span>}
                    {tweaked && <span className="tweak-note">Customized · tap to reset</span>}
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
          <label htmlFor="person">Name for the cup</label>
        </h2>
        {hint('name')}
        <input
          ref={nameRef}
          id="person"
          value={person}
          onChange={(e) => setPerson(e.target.value)}
          placeholder="e.g. Ana"
          aria-invalid={flagged('name') || undefined}
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="done"
          maxLength={24}
        />
        <p className="hint">The cashier asks for it, and the barista calls it when the drink is ready.</p>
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
          {tabCategory!.items.map((it) => {
            const on = it.name === drink && tab === category
            const a = availability(menu, tab, it.name)
            const pick = menu.picks?.orders.some((p) => p.category === tab && p.drink === it.name)
            return (
              <button key={it.name} className={`drink ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => pickDrink(tab, it.name)}>
                <span>
                  {it.name}
                  {it.say && <small className="say">“{it.say}”</small>}
                </span>
                <span className="drink-foot">
                  <span className="muted num">from {peso(it.prices.TALL)}</span>
                  {pick && <span className="tag">{menu.picks!.source}</span>}
                  {noCoffee(menu, tab, it.name) && <span className="tag tag-soft">No coffee</span>}
                  {a && <span className="tag tag-soft">{AVAILABILITY_TAG[a]}</span>}
                </span>
              </button>
            )
          })}
        </div>
        {availNote && <p className="hint">{availNote}</p>}

        {item?.variants && (
          <div className="variant">
            <p className="hint">Which one? Branches may not have every flavor.</p>
            <div className="chips" role="group" aria-label="Flavor">
              {item.variants.map((v) => (
                <button key={v} className={`chip ${variant === v ? 'on' : ''}`} aria-pressed={variant === v} onClick={() => setVariant(v)}>
                  {variant === v && <Icon name="check" size={16} />}
                  {v}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="card-box field">
        {label('temp', 'Hot or iced')}
        <div className="seg three" role="group" aria-labelledby="h-temp">
          {TEMPS.map((t) => (
            <button key={t} className={temp === t ? 'on' : ''} aria-pressed={temp === t} disabled={!temps.includes(t)} onClick={() => pickTemp(t)}>
              {t}
            </button>
          ))}
        </div>
        {!drink && <p className="hint">Pick a drink first.</p>}
        {drink && temps.length === 1 && (
          <p className="hint">
            {drink} only comes {temps[0].toLowerCase()}.
          </p>
        )}
      </section>

      <section className="card-box field">
        {label('size', 'Size', sizeInfo?.hint.split(' · ')[0])}
        <div className="seg three" role="group" aria-labelledby="h-size">
          {menu.sizes.map((s) => (
            <button key={s.code} className={size === s.code ? 'on' : ''} aria-pressed={size === s.code} onClick={() => setSize(s.code)}>
              {s.name}
              <small>{s.hint}</small>
              {item && <small>{peso(item.prices[s.code])}</small>}
            </button>
          ))}
        </div>
        <p className="hint">Tall is the smallest. Forgot the names? Saying “large” is fine too.</p>
      </section>

      {drink && groups.length > 0 && (
        <section className="card-box field extras">
          <h2>
            <span className="step-dot optional" aria-hidden="true">
              <Icon name="plus" size={14} />
            </span>
            Extras <span className="muted">Optional</span>
          </h2>
          <p className="hint">Skip this to get it the usual way. Most extras cost a little more.</p>
          {groups.map((g) => {
            const chosen = extras.find((e) => g.options.includes(e)) ?? null
            const set = (option: string | null) => setExtras((cur) => setGroupChoice(g, cur, option))

            if (g.name === 'Sweetness' && covers(g, SWEETNESS)) {
              const level = SWEETNESS.find((l) => l.option === chosen)!
              return (
                <div key={g.name} className="extra-group">
                  <h3 id="h-sweetness">
                    {g.name} <span className="muted">{level.option ?? 'Usual'}</span>
                  </h3>
                  <SugarSlider
                    levels={SWEETNESS}
                    value={level.percent}
                    onChange={(p) => {
                      set(SWEETNESS.find((l) => l.percent === p)!.option)
                      playSugar(p)
                    }}
                    labelledBy="h-sweetness"
                  />
                </div>
              )
            }

            const steps = CUPS[g.name]
            if (steps && covers(g, steps)) {
              const id = `h-${g.name.toLowerCase()}`
              return (
                <div key={g.name} className="extra-group">
                  <h3 id={id}>
                    {g.name} <span className="muted">{chosen ?? 'Usual'}</span>
                  </h3>
                  <div className="cups" role="group" aria-labelledby={id} style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
                    {steps.map((st) => {
                      const on = st.option === chosen
                      return (
                        <button
                          key={st.short}
                          className={on ? 'on' : ''}
                          aria-pressed={on}
                          aria-label={st.option ?? `Usual ${g.name.toLowerCase()}`}
                          onClick={() => {
                            set(st.option)
                            playIce(st.look)
                          }}
                        >
                          <IceCup level={st.look} steamLines={st.steam} />
                          <span>{st.short}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            }

            return (
              <div key={g.name} className="extra-group">
                <h3>{g.name}</h3>
                <div className="chips" role="group" aria-label={g.name}>
                  {g.options.map((o) => {
                    const on = extras.includes(o)
                    return (
                      <button key={o} className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => setExtras((cur) => toggleExtra(groups, cur, o))}>
                        {on && <Icon name="check" size={16} />}
                        {o}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </section>
      )}

      <footer className="dock">
        <div className="dock-inner">
          {!editing && (
            <div className="stepper" role="group" aria-label="How many">
              <button onClick={() => setQty((q) => q - 1)} disabled={qty <= 1} aria-label="One less">
                <Icon name="minus" size={18} />
              </button>
              <output className="num" aria-live="polite" aria-label={`${qty} ${qty === 1 ? 'drink' : 'drinks'}`}>
                {qty}
              </output>
              <button onClick={() => setQty((q) => q + 1)} disabled={qty >= MAX_QTY} aria-label="One more">
                <Icon name="plus" size={18} />
              </button>
            </div>
          )}
          {/* Not aria-disabled: a screen reader would call it "dimmed" and nobody would try the tap that explains. */}
          <button className={`pill primary grow ${ready ? '' : 'waiting'}`} onClick={submit}>
            {editing ? 'save drink' : qty > 1 ? `add ${qty}` : 'add'}
            {price !== null && <span className="price-tag num">{peso(price)}</span>}
          </button>
        </div>
      </footer>
    </main>
  )
}
