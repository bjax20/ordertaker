import type { StoreIconKind } from '../components/StoreIcon'

export type SizeCode = 'REG' | 'LRG'

/** A drink you might not get: a promo that may have ended, or one only some branches make. */
export type Availability = 'promo' | 'some-branches'

export interface MenuItem {
  name: string
  REG: number | null
  LRG: number | null
  /** Comes with black pearls, which can be swapped for white pearls at no charge. */
  pearl?: boolean
  availability?: Availability
}

export interface Category {
  name: string
  items: MenuItem[]
  /** Applies to every drink in the category. */
  availability?: Availability
}

export interface Rule {
  category: string
  disallowIce?: string[]
}

export interface TeaMenu {
  /** Milk tea shop (the default when a menu file doesn't say). */
  style?: 'tea'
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

/** A ready-made order: everything a TeaLine has except who it's for. */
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

/** One milk tea for one person. Saved orders from before coffee shops have no kind. */
export interface TeaLine {
  kind?: 'tea'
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

export type Temp = 'Hot' | 'Iced' | 'Blended'
export type CoffeeSize = 'TALL' | 'GRANDE' | 'VENTI'

/** What a drink is made with, which decides the extras that make sense for it. */
export type Base = 'milk' | 'espresso' | 'whip' | 'sweet' | 'tea'

export interface CoffeeItem {
  name: string
  prices: Record<CoffeeSize, number>
  /** Overrides the category's temps. */
  temps?: Temp[]
  /** Overrides the category's base. */
  base?: Base[]
  /** A flavor that must be picked, e.g. which tea bag. */
  variants?: string[]
  /** How to say a hard name, e.g. "mak-ee-AH-toh". */
  say?: string
  /** Made without coffee: overrides the category. */
  noCoffee?: boolean
  availability?: Availability
}

export interface CoffeeCategory {
  name: string
  temps: Temp[]
  base: Base[]
  items: CoffeeItem[]
  /** Every drink here is made without coffee, e.g. cream Frappuccinos. */
  noCoffee?: boolean
  availability?: Availability
}

/** One group of extras; at most one option of a group per drink unless multi. */
export interface ExtraGroup {
  name: string
  options: string[]
  multi?: boolean
  /** Only offered for drinks with this base. */
  needs?: Base
  /** Only offered at these temperatures. */
  temps?: Temp[]
}

/** A ready-made order from people's posts: everything a CoffeeLine has except who it's for. */
export interface CoffeePick {
  category: string
  drink: string
  variant?: string
  temp: Temp
  size: CoffeeSize
  extras: string[]
  /** How many posts recommended it. */
  posts: number
}

export interface CoffeeMenu {
  style: 'coffee'
  id: string
  name: string
  description?: string
  icon?: StoreIconKind
  country: string
  currency: string
  sizes: { code: CoffeeSize; name: string; hint: string }[]
  categories: CoffeeCategory[]
  /** In the order a barista calls them out. */
  extras: ExtraGroup[]
  picks?: { source: string; posts: number; orders: CoffeePick[] }
  /** What happens at the counter, for first-timers. */
  tips?: string[]
}

export type StoreMenu = TeaMenu | CoffeeMenu

/** One coffee shop drink for one person. */
export interface CoffeeLine {
  kind: 'coffee'
  id: string
  /** Also the name for the cup. */
  person: string
  category: string
  drink: string
  variant?: string
  temp: Temp
  size: CoffeeSize
  extras: string[]
}

export type OrderLine = TeaLine | CoffeeLine

export type Dining = 'here' | 'to-go'

export interface Order {
  storeId: string
  createdAt: number
  locked: boolean
  lines: OrderLine[]
  /** For here or to go: coffee shops ask at the end. */
  dining?: Dining
}
