/**
 * Unique id for an order line. crypto.randomUUID only exists in secure contexts (https or localhost),
 * so opening the app over plain http on a LAN address (e.g. a phone at http://192.168.x.x:5173) would
 * make it throw. Fall back to getRandomValues, which works everywhere.
 */
export function newId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}
