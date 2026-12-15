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

const NAMES_KEY = 'ordertaker:names'
const MAX_NAMES = 8

/** Names typed before, most recent first, offered as one-tap buttons. Kept on this phone only. */
export function loadNames(): string[] {
  try {
    const names = JSON.parse(localStorage.getItem(NAMES_KEY) ?? '[]')
    return Array.isArray(names) ? names.filter((n) => typeof n === 'string') : []
  } catch {
    return []
  }
}

/** Puts a name first in the remembered list (once, ignoring case). */
export function rememberName(name: string): void {
  const n = name.trim()
  if (!n) return
  const rest = loadNames().filter((x) => x.toLowerCase() !== n.toLowerCase())
  try {
    localStorage.setItem(NAMES_KEY, JSON.stringify([n, ...rest].slice(0, MAX_NAMES)))
  } catch {
    /* storage full or blocked: the buttons just won't remember */
  }
}
