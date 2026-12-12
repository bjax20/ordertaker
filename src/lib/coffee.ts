import type { CoffeeItem, CoffeeLine, CoffeeMenu, CoffeePick, ExtraGroup, Temp } from './types'

export function findCoffee(menu: CoffeeMenu, category: string, drink: string): CoffeeItem | undefined {
  return menu.categories.find((c) => c.name === category)?.items.find((i) => i.name === drink)
}

/** Hot, iced or blended: the drink's own list, else its category's. */
export function drinkTemps(menu: CoffeeMenu, category: string, drink: string): Temp[] {
  const cat = menu.categories.find((c) => c.name === category)
  return cat?.items.find((i) => i.name === drink)?.temps ?? cat?.temps ?? []
}

/** Made without coffee, so fine for kids: the drink's own flag, else its category's. */
export function noCoffee(menu: CoffeeMenu, category: string, drink: string): boolean {
  const cat = menu.categories.find((c) => c.name === category)
  return cat?.items.find((i) => i.name === drink)?.noCoffee ?? cat?.noCoffee ?? false
}

/** The extras that make sense for this drink at this temperature, in the order a barista calls them. */
export function extraGroups(menu: CoffeeMenu, category: string, drink: string, temp: Temp | null): ExtraGroup[] {
  const cat = menu.categories.find((c) => c.name === category)
  const base = cat?.items.find((i) => i.name === drink)?.base ?? cat?.base ?? []
  return menu.extras.filter(
    (g) => (!g.needs || base.includes(g.needs)) && (!g.temps || (temp !== null && g.temps.includes(temp))),
  )
}

/** Keep only the extras still offered, e.g. after switching from iced to hot drops "Light ice". */
export function keepExtras(groups: ExtraGroup[], extras: string[]): string[] {
  const offered = new Set(groups.flatMap((g) => g.options))
  return extras.filter((e) => offered.has(e))
}

/** Tap an extra: in a pick-one group it replaces the group's other choice; tapping it again removes it. */
export function toggleExtra(groups: ExtraGroup[], extras: string[], option: string): string[] {
  if (extras.includes(option)) return extras.filter((e) => e !== option)
  const group = groups.find((g) => g.options.includes(option))
  const rest = group && !group.multi ? extras.filter((e) => !group.options.includes(e)) : extras
  return [...rest, option]
}

/** Set a pick-one group to one option, or back to the usual way (null). */
export function setGroupChoice(group: ExtraGroup, extras: string[], option: string | null): string[] {
  const rest = extras.filter((e) => !group.options.includes(e))
  return option ? [...rest, option] : rest
}

/** Extras in calling order (the menu's order), whatever order they were tapped in. */
export function sortExtras(menu: CoffeeMenu, extras: string[]): string[] {
  const order = menu.extras.flatMap((g) => g.options)
  return [...extras].sort((a, b) => order.indexOf(a) - order.indexOf(b))
}

/** Base price for the size. Extras aren't priced: they vary, and the till adds them. */
export function coffeePrice(menu: CoffeeMenu, line: Pick<CoffeeLine, 'category' | 'drink' | 'size'>): number {
  return findCoffee(menu, line.category, line.drink)?.prices[line.size] ?? 0
}

export function sizeName(menu: CoffeeMenu, line: Pick<CoffeeLine, 'size'>): string {
  return menu.sizes.find((s) => s.code === line.size)?.name ?? line.size
}

/**
 * How the drink is said: size, then hot/iced, then the drink. Hot/iced is left out when the drink
 * only comes one way (a Frappuccino is always blended, a Cold Brew always iced).
 */
export function coffeeTitle(menu: CoffeeMenu, line: Omit<CoffeeLine, 'id' | 'person' | 'kind' | 'extras'>): string {
  const temps = drinkTemps(menu, line.category, line.drink)
  const temp = temps.length > 1 ? `${line.temp} ` : ''
  const variant = line.variant ? ` · ${line.variant}` : ''
  return `${sizeName(menu, line)} ${temp}${line.drink}${variant}`
}

export interface CoffeeRow {
  key: string
  qty: number
  title: string
  extras: string[]
  /** Names for the cups, one per drink. */
  names: string[]
}

/** Merge identical drinks into one row; the names stay, since each cup gets one. */
export function coffeeRows(menu: CoffeeMenu, lines: CoffeeLine[]): CoffeeRow[] {
  const rows = new Map<string, CoffeeRow>()
  for (const l of lines) {
    const extras = sortExtras(menu, l.extras)
    const title = coffeeTitle(menu, l)
    const key = [title, extras.join('+')].join('|')
    const row = rows.get(key)
    if (row) {
      row.qty += 1
      row.names.push(l.person)
    } else rows.set(key, { key, qty: 1, title, extras, names: [l.person] })
  }
  return [...rows.values()]
}

export function pickPrice(menu: CoffeeMenu, p: CoffeePick): number {
  return coffeePrice(menu, p)
}
