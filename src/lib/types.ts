export type SizeCode = 'REG' | 'LRG'

export interface MenuItem {
  name: string
  REG: number | null
  LRG: number | null
}

export interface Category {
  name: string
  items: MenuItem[]
}

export interface Rule {
  category: string
  disallowIce?: string[]
}

export interface StoreMenu {
  id: string
  name: string
  country: string
  currency: string
  sizes: Record<SizeCode, string>
  rules: Rule[]
  categories: Category[]
  toppings: { name: string; price: number }[]
  sugar_levels: { name: string; percent: number }[]
  ice_levels: string[]
}

/** One drink for one person. */
export interface OrderLine {
  id: string
  person: string
  category: string
  drink: string
  size: SizeCode
  sugar: number
  ice: string
  toppings: string[]
}

export interface Order {
  storeId: string
  createdAt: number
  locked: boolean
  lines: OrderLine[]
}
