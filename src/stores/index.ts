import type { StoreMenu } from '../lib/types'
import coco from './coco-ph.json'
import starbucks from './starbucks-ph.json'

/** Add a new shop: drop a JSON file in this folder and list it here. */
export const STORES: StoreMenu[] = [coco as StoreMenu, starbucks as StoreMenu]

export function getStore(id: string): StoreMenu {
  return STORES.find((s) => s.id === id) ?? STORES[0]
}
