import type { Order } from './types'

const KEY = 'ordertaker:order'
/** Pre-rename key: read once so an order in progress survives the update. */
const LEGACY_KEY = 'ordernamin:order'
export const ORDER_TTL_MS = 24 * 60 * 60 * 1000

export function newOrder(storeId: string): Order {
  return { storeId, createdAt: Date.now(), locked: false, lines: [] }
}

/** Load the saved order; drop it if it is older than 24 hours. */
export function loadOrder(now = Date.now()): Order | null {
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY_KEY)
    if (!raw) return null
    const order = JSON.parse(raw) as Order
    if (now - order.createdAt > ORDER_TTL_MS) {
      localStorage.removeItem(KEY)
      localStorage.removeItem(LEGACY_KEY)
      return null
    }
    return order
  } catch {
    return null
  }
}

export function saveOrder(order: Order | null): void {
  localStorage.removeItem(LEGACY_KEY)
  if (order) localStorage.setItem(KEY, JSON.stringify(order))
  else localStorage.removeItem(KEY)
}
