import { coffeePrice, coffeeTitle, sortExtras } from './coffee'
import type { Availability, CoffeeLine, CoffeeMenu, MenuItem, OrderLine, SizeCode, StoreMenu, TeaLine, TeaMenu, TrendingOrder } from './types'

export function isCoffeeMenu(menu: StoreMenu): menu is CoffeeMenu {
  return menu.style === 'coffee'
}

export function isCoffeeLine(line: OrderLine): line is CoffeeLine {
  return line.kind === 'coffee'
}

export const MAX_TOPPINGS = 3

export function findItem(menu: TeaMenu, category: string, drink: string): MenuItem | undefined {
  return menu.categories.find((c) => c.name === category)?.items.find((i) => i.name === drink)
}

/** Whether a drink might not be there: its own flag, else its category's. */
export function availability(menu: StoreMenu, category: string, drink: string): Availability | undefined {
  const cats: { name: string; availability?: Availability; items: { name: string; availability?: Availability }[] }[] =
    menu.categories
  const cat = cats.find((c) => c.name === category)
  return cat?.items.find((i) => i.name === drink)?.availability ?? cat?.availability
}

export const AVAILABILITY_TAG: Record<Availability, string> = {
  promo: 'Promo',
  'some-branches': 'Some branches',
}

/** One line warning that the drink (or a whole category, if no drink) may not be on hand. */
export function availabilityHint(a: Availability, what: string): string {
  return a === 'promo'
    ? `${what} is a promo and may have ended. Check the menu board first.`
    : `Not every branch has ${what}. Check the menu board first.`
}

export function availableSizes(item: MenuItem): SizeCode[] {
  return (['REG', 'LRG'] as const).filter((s) => item[s] !== null)
}

export function allowedIce(menu: TeaMenu, category: string): string[] {
  const blocked = new Set(
    menu.rules.filter((r) => r.category === category).flatMap((r) => r.disallowIce ?? []),
  )
  return menu.ice_levels.filter((i) => !blocked.has(i))
}

/** Price of one drink. A line from another kind of shop (an old saved order) counts as 0. */
export function linePrice(menu: StoreMenu, line: OrderLine): number {
  if (isCoffeeLine(line)) return isCoffeeMenu(menu) ? coffeePrice(menu, line) : 0
  return isCoffeeMenu(menu) ? 0 : teaLinePrice(menu, line)
}

function teaLinePrice(menu: TeaMenu, line: TeaLine): number {
  const base = findItem(menu, line.category, line.drink)?.[line.size] ?? 0
  const extras = line.toppings.reduce(
    (sum, t) => sum + (menu.toppings.find((x) => x.name === t)?.price ?? 0),
    0,
  )
  return base + extras
}

/** Text the cashier reads. Always explicit, never blank. */
export function sugarLabel(percent: number): string {
  return `${percent}% sugar`
}

export function iceLabel(ice: string): string {
  if (ice === 'Warm' || ice === 'Hot') return ice
  if (ice === 'Normal') return 'Normal ice'
  return ice.charAt(0) + ice.slice(1).toLowerCase()
}

/** The free black-to-white pearl swap, worded for the cashier. */
export const WHITE_PEARL_SWAP = 'White pearl instead of black'

/** Whether a drink is one of the store's trending orders. */
export function isTrending(menu: TeaMenu, category: string, drink: string): boolean {
  return menu.trending?.orders.some((o) => o.category === category && o.drink === drink) ?? false
}

/** Price of a trending order, priced exactly like a real line. */
export function trendingPrice(menu: TeaMenu, t: TrendingOrder): number {
  return teaLinePrice(menu, { ...t, id: '', person: '' })
}

export type TrendTier = 'Viral' | 'Popular' | 'Hidden gem'

/** How famous a trending order is, as a word instead of a rank. */
export function trendTier(videos: number): TrendTier {
  if (videos >= 10) return 'Viral'
  if (videos >= 3) return 'Popular'
  return 'Hidden gem'
}

export interface CardRow {
  key: string
  qty: number
  size: SizeCode
  drink: string
  sugar: number
  ice: string
  toppings: string[]
  whitePearl: boolean
}

/** Merge identical drinks (same drink, size, sugar, ice, pearls, toppings) into one row with a quantity. */
export function cashierRows(lines: TeaLine[]): CardRow[] {
  const rows = new Map<string, CardRow>()
  for (const l of lines) {
    const toppings = [...l.toppings].sort()
    const whitePearl = !!l.whitePearl
    const key = [l.drink, l.size, l.sugar, l.ice, whitePearl ? 'wp' : '', toppings.join('+')].join('|')
    const existing = rows.get(key)
    if (existing) existing.qty += 1
    else rows.set(key, { key, qty: 1, size: l.size, drink: l.drink, sugar: l.sugar, ice: l.ice, toppings, whitePearl })
  }
  return [...rows.values()]
}

export interface PersonBill {
  person: string
  total: number
  lines: OrderLine[]
}

export function splitBill(menu: StoreMenu, lines: OrderLine[]): PersonBill[] {
  const bills = new Map<string, PersonBill>()
  for (const l of lines) {
    const key = l.person.trim().toLowerCase()
    const bill = bills.get(key) ?? { person: l.person.trim(), total: 0, lines: [] }
    bill.total += linePrice(menu, l)
    bill.lines.push(l)
    bills.set(key, bill)
  }
  return [...bills.values()]
}

export function peso(n: number): string {
  return `₱${n.toLocaleString('en-PH')}`
}

export function splitBillText(menu: StoreMenu, lines: OrderLine[]): string {
  const bills = splitBill(menu, lines)
  const grand = bills.reduce((s, b) => s + b.total, 0)
  const body = bills.map((b) => {
    const drinks = b.lines
      .map((l) =>
        isCoffeeLine(l)
          ? isCoffeeMenu(menu)
            ? coffeeTitle(menu, l)
            : l.drink
          : `${l.drink} (${l.size === 'LRG' ? 'L' : 'R'})`,
      )
      .join(', ')
    return `${b.person}: ${peso(b.total)} — ${drinks}`
  })
  return [
    `${menu.name} order · ${lines.length} drink${lines.length === 1 ? '' : 's'}`,
    ...body,
    `Total: ${peso(grand)}`,
    'Prices may vary by branch.',
  ].join('\n')
}

/** One drink in two lines of text for the receipt: what it is, then how it's made. */
export function lineSummary(menu: StoreMenu, l: OrderLine): { title: string; details: string } {
  if (isCoffeeLine(l)) {
    if (!isCoffeeMenu(menu)) return { title: l.drink, details: '' }
    return { title: coffeeTitle(menu, l), details: sortExtras(menu, l.extras).join(' · ') }
  }
  if (isCoffeeMenu(menu)) return { title: l.drink, details: '' }
  const details = [sugarLabel(l.sugar), iceLabel(l.ice)]
  if (l.whitePearl) details.push('White pearl')
  let text = details.join(' · ')
  if (l.toppings.length > 0) text += ` · + ${l.toppings.join(', ')}`
  return { title: `${menu.sizes[l.size]} ${l.drink}`, details: text }
}

/** Who a drink is for when no name is typed: the person holding the phone. */
export const ME = 'Me'

/** "your" for the person holding the phone, else "Ana's". */
export function whose(person: string): string {
  return person === ME ? 'your' : `${person}'s`
}

/** "you" for the person holding the phone, else "Ana". */
export function forWhom(person: string): string {
  return person === ME ? 'you' : person
}
