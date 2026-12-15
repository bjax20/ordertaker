import { useEffect, useRef, useState } from 'react'
import { IceCup } from '../components/CupIcon'
import { SugarSlider } from '../components/SugarSlider'
import { Icon } from '../components/Icon'
import { newId } from '../lib/id'
import { playIce, playSugar } from '../lib/sound'
import {
  allowedIce,
  availability,
  availabilityHint,
  AVAILABILITY_TAG,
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
import type { SizeCode, TeaLine, TeaMenu, TrendingOrder } from '../lib/types'

interface Props {
  menu: TeaMenu
  editing?: TeaLine
  /** One line when editing; when adding, one line per copy (each its own drink, so each can be edited or removed alone). */
  onSave: (lines: TeaLine[]) => void
  onCancel: () => void
}

type Field = 'name' | 'drink' | 'size' | 'sugar' | 'ice'
const FIELDS: Field[] = ['name', 'drink', 'size', 'sugar', 'ice']
/** What to tell someone who taps the gray button with this field still empty. */
/** Most copies of one drink added in a single tap. */
const MAX_QTY = 10

const NEEDS: Record<Field, string> = {
  name: 'Type a name',
  drink: 'Pick a drink',
  size: 'Pick a size',
  sugar: 'Pick a sugar level',
  ice: 'Pick an ice level',
}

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
  // How many of this exact drink to add. Only when adding; an edit changes one drink.
  const [qty, setQty] = useState(1)
  const nameRef = useRef<HTMLInputElement>(null)
  // Bumped each time the gray button is tapped; non-zero means show what's missing.
  const [nudges, setNudges] = useState(0)
  const tabsRef = useRef<HTMLDivElement>(null)
  const trendsRef = useRef<HTMLDivElement>(null)

  // Editing a drink: bring its recommended card (exact or customized) into view in the strip.
  useEffect(() => {
    const strip = trendsRef.current
    const card = strip?.querySelector<HTMLElement>('.trend.on, .trend.tweaked')
    if (strip && card) strip.scrollLeft = Math.max(0, card.offsetLeft - strip.offsetLeft - 20)
  }, [])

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
  // Warn about the picked drink if it might not be there, else about the whole tab if it's all promo or branch-only.
  const tabCategory = menu.categories.find((c) => c.name === tab)
  const pickedHere = drink && category === tab ? availability(menu, tab, drink) : undefined
  const availNote = pickedHere
    ? availabilityHint(pickedHere, drink!)
    : tabCategory?.availability && availabilityHint(tabCategory.availability, tabCategory.name)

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
  // Every required choice must be made before saving; tapping early points at what's left.
  const ready = missing.length === 0

  /** Gray button tapped: flag every empty field and take them to the first one. */
  const showMissing = () => {
    setNudges((n) => n + 1)
    const first = missing[0]
    if (first === 'name') {
      nameRef.current?.focus({ preventScroll: true })
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document
      .getElementById(`h-${first}`)
      ?.closest('section')
      ?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' })
  }

  const flagged = (field: Field) => nudges > 0 && missing.includes(field)

  const submit = () => {
    if (!ready) return showMissing()
    const line = (id: string): TeaLine => ({
      id,
      person: person.trim(),
      category,
      drink: drink!,
      size: size!,
      sugar: sugar!,
      ice: ice!,
      toppings,
      ...(whitePearl && item?.pearl ? { whitePearl: true } : {}),
    })
    onSave(editing ? [line(editing.id)] : Array.from({ length: qty }, () => line(newId())))
  }

  const unitPrice = item && size ? linePrice(menu, { category, drink: drink!, size, toppings } as TeaLine) : null
  const price = unitPrice === null ? null : unitPrice * (editing ? 1 : qty)


  /** Numbered step marker that turns into a check once the field is filled. */
  const step = (field: Field) => {
    const done = !missing.includes(field)
    return (
      <span className={`step-dot ${done ? 'done' : flagged(field) ? 'needed' : ''}`} aria-hidden="true">
        {done ? <Icon name="check" size={14} /> : FIELDS.indexOf(field) + 1}
      </span>
    )
  }

  /** Red hint under a heading; re-mounted on every tap so the shake replays. */
  const hint = (field: Field) =>
    flagged(field) && (
      <p key={nudges} className="needs" role="alert">
        {NEEDS[field]}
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

  /** Short names under the ice cups; the full name shows in the heading once chosen. */
  const ICE_SHORT: Record<string, string> = { 'More Ice': 'More', Normal: 'Normal', 'Less Ice': 'Less', 'No Ice': 'None' }
  /** Spoken name: the full name, plus the word on screen when it's not in it ("None, No ice"), for people who tap by voice. */
  const iceName = (l: string) => {
    const short = ICE_SHORT[l] ?? l
    return iceLabel(l).toLowerCase().includes(short.toLowerCase()) ? iceLabel(l) : `${short}, ${iceLabel(l)}`
  }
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

      {menu.trending && (
        <section className="card-box field" aria-labelledby="h-trending">
          <h2 id="h-trending">
            <span className="tag">{menu.trending.source}</span>
            Recommended
          </h2>
          <div className="trends" ref={trendsRef}>
            {menu.trending.orders.map((t) => {
              const on = matchesTrending(t)
              // Same drink as this preset but with changes: tapping resets it to the preset.
              const tweaked = !on && t.category === category && t.drink === drink
              const tier = trendTier(t.videos)
              return (
                <button
                  key={t.drink}
                  className={`trend ${on ? 'on' : tweaked ? 'tweaked' : ''}`}
                  aria-pressed={on}
                  onClick={() => (on ? clearDrink() : applyTrending(t))}
                >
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
          <label htmlFor="person">Who's it for?</label>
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
                    {(() => {
                      const a = availability(menu, tab, it.name)
                      return a && <span className="tag tag-soft">{AVAILABILITY_TAG[a]}</span>
                    })()}
                  </span>
                </button>
              )
            })}
        </div>
        {availNote && <p className="hint">{availNote}</p>}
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
          onChange={(p) => {
            setSugar(p)
            playSugar(p)
          }}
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
              aria-label={iceName(l)}
              disabled={!ices.includes(l)}
              onClick={() => {
                setIce(l)
                playIce(l)
              }}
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
          {/* Looks gray until ready but stays tappable, so a tap can point at what's missing. */}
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
