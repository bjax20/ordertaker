import { describe, expect, it } from 'vitest'
import { getStore } from '../stores'
import {
  allowedIce,
  availability,
  availableSizes,
  cashierRows,
  findItem,
  iceLabel,
  linePrice,
  splitBill,
  splitBillText,
} from './order'
import type { TeaLine, TeaMenu } from './types'

const menu = getStore('coco-ph') as TeaMenu

const line = (over: Partial<TeaLine>): TeaLine => ({
  id: Math.random().toString(36),
  person: 'Ana',
  category: 'Milk Tea',
  drink: 'Pearl Milk Tea',
  size: 'LRG',
  sugar: 50,
  ice: 'Less Ice',
  toppings: [],
  ...over,
})

describe('menu rules', () => {
  it('offers only the sizes a drink has', () => {
    expect(availableSizes(findItem(menu, 'Fruit Tea', 'Lemon Dunk')!)).toEqual(['LRG'])
    expect(availableSizes(findItem(menu, 'Juice', 'Lemon w/ Yakult')!)).toEqual(['REG'])
    expect(availableSizes(findItem(menu, 'Milk Tea', 'Pearl Milk Tea')!)).toEqual(['REG', 'LRG'])
  })

  it('flags promo and branch-only drinks, by drink or by whole category', () => {
    expect(availability(menu, 'Coffee', 'Mocha Coffee')).toBe('some-branches')
    expect(availability(menu, 'Matcha Cream', 'Matcha Cream Milk Tea')).toBe('promo')
    expect(availability(menu, 'Slush', 'Matcha Cream Passion Fruit Slush')).toBe('promo')
    expect(availability(menu, 'Fruit Tea', 'Orange Mountain Tea')).toBe('some-branches')
    expect(availability(menu, 'Slush', 'Taro Slush')).toBeUndefined()
    expect(availability(menu, 'Milk Tea', 'Pearl Milk Tea')).toBeUndefined()
  })

  it('blocks Warm and Hot for Slush only', () => {
    expect(allowedIce(menu, 'Slush')).not.toContain('Hot')
    expect(allowedIce(menu, 'Slush')).not.toContain('Warm')
    expect(allowedIce(menu, 'Milk Tea')).toContain('Hot')
  })
})

describe('prices', () => {
  it('adds topping prices to the size price', () => {
    expect(linePrice(menu, line({ toppings: ['Pudding', 'Salty Cream'] }))).toBe(110 + 25 + 30)
  })

  it('splits the bill per person, case-insensitive on names', () => {
    const bills = splitBill(menu, [
      line({ person: 'Ana' }),
      line({ person: 'ana ', size: 'REG' }),
      line({ person: 'Ben', drink: 'Taro Milk Tea', size: 'REG' }),
    ])
    expect(bills.map((b) => [b.person, b.total])).toEqual([
      ['Ana', 210],
      ['Ben', 110],
    ])
  })

  it('writes a pasteable split-bill message with a disclaimer', () => {
    const text = splitBillText(menu, [line({})])
    expect(text).toContain('Ana: ₱110')
    expect(text).toContain('Total: ₱110')
    expect(text).toContain('Prices may vary by branch.')
  })
})

describe('cashier card', () => {
  it('merges identical drinks regardless of topping order or person', () => {
    const rows = cashierRows([
      line({ person: 'Ana', toppings: ['Pudding', 'Pearl'] }),
      line({ person: 'Ben', toppings: ['Pearl', 'Pudding'] }),
      line({ person: 'Cy', sugar: 30 }),
    ])
    expect(rows).toHaveLength(2)
    expect(rows[0].qty).toBe(2)
    expect(rows[1].qty).toBe(1)
  })

  it('always spells out ice', () => {
    expect(iceLabel('Normal')).toBe('Normal ice')
    expect(iceLabel('Less Ice')).toBe('Less ice')
    expect(iceLabel('Hot')).toBe('Hot')
  })
})
