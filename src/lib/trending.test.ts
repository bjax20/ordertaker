import { describe, expect, it } from 'vitest'
import { getStore } from '../stores'
import { allowedIce, availableSizes, cashierRows, findItem, MAX_TOPPINGS, trendingPrice, trendTier } from './order'
import type { TeaLine, TeaMenu } from './types'

const menu = getStore('coco-ph') as TeaMenu
const trending = menu.trending!.orders

describe('trending orders', () => {
  it('only lists real menu items with valid choices', () => {
    for (const t of trending) {
      const item = findItem(menu, t.category, t.drink)
      expect(item, t.drink).toBeDefined()
      expect(availableSizes(item!)).toContain(t.size)
      expect(menu.sugar_levels.map((l) => l.percent)).toContain(t.sugar)
      expect(allowedIce(menu, t.category)).toContain(t.ice)
      expect(t.toppings.length).toBeLessThanOrEqual(MAX_TOPPINGS)
      for (const top of t.toppings) expect(menu.toppings.map((x) => x.name)).toContain(top)
      if (t.whitePearl) expect(item!.pearl, `${t.drink} has pearls to swap`).toBe(true)
    }
  })

  it('prices the TikTok 2 Ladies at the P150 every post quotes (white pearl swap is free)', () => {
    expect(trendingPrice(menu, trending.find((t) => t.drink === '2 Ladies')!)).toBe(150)
  })

  it('names fame in words: Viral, Popular, Hidden gem', () => {
    expect(trending.map((t) => trendTier(t.videos))).toEqual([
      'Viral',
      'Popular',
      'Popular',
      'Hidden gem',
      'Hidden gem',
      'Hidden gem',
    ])
  })

  it('matches the prices the posts quote', () => {
    const price = (drink: string) => trendingPrice(menu, trending.find((t) => t.drink === drink)!)
    expect(price('3 Buddies')).toBe(130)
    expect(price('Chocolate w/ Pudding & Pearl')).toBe(160)
  })

  it('is sorted by how many posts recommended it', () => {
    const videos = trending.map((t) => t.videos)
    expect(videos).toEqual([...videos].sort((a, b) => b - a))
  })
})

describe('pearl swap', () => {
  const line = (whitePearl?: boolean): TeaLine => ({
    id: Math.random().toString(36),
    person: 'Ana',
    category: 'Milk Tea',
    drink: '2 Ladies',
    size: 'LRG',
    sugar: 50,
    ice: 'Less Ice',
    toppings: ['Salty Cream'],
    whitePearl,
  })

  it('does not merge black-pearl and white-pearl versions on the cashier card', () => {
    const rows = cashierRows([line(), line(true), line(true)])
    expect(rows).toHaveLength(2)
    expect(rows.find((r) => r.whitePearl)?.qty).toBe(2)
  })
})
