import { describe, expect, it } from 'vitest'
import { getStore } from '../stores'
import { coffeeRows, coffeeTitle, drinkTemps, extraGroups, findCoffee, keepExtras, noCoffee, setGroupChoice, toggleExtra } from './coffee'
import { isCoffeeMenu, linePrice, lineSummary, trendTier } from './order'
import type { CoffeeLine, CoffeeMenu } from './types'

const menu = getStore('starbucks-ph') as CoffeeMenu

const line = (over: Partial<CoffeeLine>): CoffeeLine => ({
  kind: 'coffee',
  id: Math.random().toString(36),
  person: 'Ana',
  category: 'Coffee',
  drink: 'White Chocolate Mocha',
  temp: 'Iced',
  size: 'GRANDE',
  extras: [],
  ...over,
})

describe('starbucks menu', () => {
  it('is a coffee menu with three sizes and a temp for every drink', () => {
    expect(isCoffeeMenu(menu)).toBe(true)
    expect(menu.sizes.map((s) => s.name)).toEqual(['Tall', 'Grande', 'Venti'])
    for (const c of menu.categories)
      for (const i of c.items) {
        expect(drinkTemps(menu, c.name, i.name).length, i.name).toBeGreaterThan(0)
        expect(i.prices.TALL).toBeLessThanOrEqual(i.prices.GRANDE)
        expect(i.prices.GRANDE).toBeLessThanOrEqual(i.prices.VENTI)
      }
  })

  it('only lists picks that can be ordered as written', () => {
    for (const p of menu.picks!.orders) {
      expect(findCoffee(menu, p.category, p.drink), p.drink).toBeDefined()
      expect(drinkTemps(menu, p.category, p.drink)).toContain(p.temp)
      const offered = extraGroups(menu, p.category, p.drink, p.temp).flatMap((g) => g.options)
      for (const e of p.extras) expect(offered, `${p.drink}: ${e}`).toContain(e)
    }
  })

  it('sorts picks by how many posts named them', () => {
    const posts = menu.picks!.orders.map((p) => p.posts)
    expect(posts).toEqual([...posts].sort((a, b) => b - a))
    expect(trendTier(posts[0])).toBe('Popular')
  })
})

describe('no coffee tag', () => {
  it('marks drinks without coffee so parents can spot them', () => {
    expect(noCoffee(menu, 'Cream Frappuccino', 'Chocolate Chip Cream Frappuccino')).toBe(true)
    expect(noCoffee(menu, 'Cream Frappuccino', 'Pure Matcha Cream Frappuccino')).toBe(false)
    expect(noCoffee(menu, 'Coffee Frappuccino', 'Java Chip Frappuccino')).toBe(false)
    expect(noCoffee(menu, 'Chocolate', 'Signature Chocolate')).toBe(true)
  })
})

describe('extras', () => {
  const groups = extraGroups(menu, 'Coffee', 'White Chocolate Mocha', 'Iced')
  const names = groups.map((g) => g.name)

  it('offers only what fits the drink and temperature', () => {
    expect(names).toContain('Milk')
    expect(names).toContain('Ice')
    expect(names).toContain('Whipped cream')
    expect(names).not.toContain('Heat')
    expect(extraGroups(menu, 'Coffee', 'Cold Brew', 'Iced').map((g) => g.name)).not.toContain('Milk')
    expect(extraGroups(menu, 'Coffee Frappuccino', 'Java Chip Frappuccino', 'Blended').map((g) => g.name)).toContain('Add-ins')
  })

  it('keeps one choice per group, except multi groups', () => {
    let e = toggleExtra(groups, [], 'Oat milk')
    e = toggleExtra(groups, e, 'Soy milk')
    expect(e).toEqual(['Soy milk'])
    e = toggleExtra(groups, e, 'Vanilla syrup')
    e = toggleExtra(groups, e, 'Caramel syrup')
    expect(e).toEqual(['Soy milk', 'Vanilla syrup', 'Caramel syrup'])
    expect(toggleExtra(groups, e, 'Soy milk')).toEqual(['Vanilla syrup', 'Caramel syrup'])
  })

  it('drops ice extras when switching to hot', () => {
    const hot = extraGroups(menu, 'Coffee', 'White Chocolate Mocha', 'Hot')
    expect(keepExtras(hot, ['Light ice', 'Oat milk'])).toEqual(['Oat milk'])
  })
})

describe('coffee cashier card', () => {
  it('says size, then hot/iced, then the drink; skips hot/iced when the drink only comes one way', () => {
    expect(coffeeTitle(menu, line({}))).toBe('Grande Iced White Chocolate Mocha')
    expect(coffeeTitle(menu, line({ category: 'Coffee Frappuccino', drink: 'Java Chip Frappuccino', temp: 'Blended', size: 'VENTI' }))).toBe(
      'Venti Java Chip Frappuccino',
    )
    expect(
      coffeeTitle(menu, line({ category: 'Tea & Matcha', drink: 'Full-Leaf Brewed Tea', temp: 'Hot', variant: 'Hibiscus', size: 'TALL' })),
    ).toBe('Tall Full-Leaf Brewed Tea · Hibiscus')
  })

  it('merges identical drinks but keeps every name for the cups', () => {
    const rows = coffeeRows(menu, [
      line({ person: 'Ana', extras: ['Vanilla syrup', 'Oat milk'] }),
      line({ person: 'Ben', extras: ['Oat milk', 'Vanilla syrup'] }),
      line({ person: 'Cy' }),
    ])
    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({ qty: 2, names: ['Ana', 'Ben'], extras: ['Vanilla syrup', 'Oat milk'] })
    expect(rows[1].names).toEqual(['Cy'])
  })

  it('prices by size only and summarizes for the receipt', () => {
    expect(linePrice(menu, line({}))).toBe(200)
    expect(linePrice(menu, line({ size: 'VENTI', extras: ['Oat milk'] }))).toBe(215)
    expect(lineSummary(menu, line({ extras: ['Oat milk', 'Extra shot'] }))).toEqual({
      title: 'Grande Iced White Chocolate Mocha',
      details: 'Extra shot · Oat milk',
    })
  })
})

describe('sweetness and ice pickers', () => {
  it('sets one choice per group, or goes back to the usual way', () => {
    const sweet = menu.extras.find((g) => g.name === 'Sweetness')!
    expect(setGroupChoice(sweet, ['Oat milk', 'Less sweet'], 'Extra sweet')).toEqual(['Oat milk', 'Extra sweet'])
    expect(setGroupChoice(sweet, ['Oat milk', 'Less sweet'], null)).toEqual(['Oat milk'])
  })
})
