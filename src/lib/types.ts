import type { StoreIconKind } from '../components/StoreIcon'

export type SizeCode = 'REG' | 'LRG'

export interface MenuItem {
  name: string
  REG: number | null
  LRG: number | null
  /** Comes with black pearls, which can be swapped for white pearls at no charge. */
  pearl?: boolean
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
  /** One short line under the shop name on the home screen. */
  description?: string
  /** Generic picture of what the shop sells, shown instead of its real logo. */
  icon?: StoreIconKind
  country: string
  currency: string
  sizes: Record<SizeCode, string>
  rules: Rule[]
  categories: Category[]
  toppings: { name: string; price: number }[]
  /** Popular orders gathered from social posts; tapping one fills in the whole drink. */
  trending?: {
    source: string
    posts: number
    orders: TrendingOrder[]
  }
  sugar_levels: { name: string; percent: number }[]
  ice_levels: string[]
}

/** A ready-made order: everything an OrderLine has except who it's for. */
export interface TrendingOrder {
  category: string
  drink: string
  size: SizeCode
  sugar: number
  ice: string
  toppings: string[]
  whitePearl?: boolean
  /** How many posts recommended it. */
  videos: number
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
  /** Black pearls swapped for white (free). Only on drinks whose menu item has pearl: true. */
  whitePearl?: boolean
}

export interface Order {
  storeId: string
  createdAt: number
  locked: boolean
  lines: OrderLine[]
}
