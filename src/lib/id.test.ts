import { afterEach, describe, expect, it } from 'vitest'
import { newId } from './id'

const original = crypto.randomUUID

describe('newId', () => {
  afterEach(() => {
    Object.defineProperty(crypto, 'randomUUID', { value: original, configurable: true, writable: true })
  })

  it('works without crypto.randomUUID (plain http on a LAN address)', () => {
    Object.defineProperty(crypto, 'randomUUID', { value: undefined, configurable: true, writable: true })
    const a = newId()
    const b = newId()
    expect(a).toMatch(/^[0-9a-f]{32}$/)
    expect(a).not.toBe(b)
  })

  it('uses randomUUID when it exists', () => {
    expect(newId()).toMatch(/^[0-9a-f-]{36}$/)
  })
})
