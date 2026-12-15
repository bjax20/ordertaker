import { beforeEach, describe, expect, it, vi } from 'vitest'
import { forWhom, ME, whose } from './order'
import { loadNames, rememberName } from './storage'

describe('wording for the person holding the phone', () => {
  it('says "your" and "you" for a drink with no name', () => {
    expect(whose(ME)).toBe('your')
    expect(forWhom(ME)).toBe('you')
  })
  it('uses the name otherwise', () => {
    expect(whose('Ana')).toBe("Ana's")
    expect(forWhom('Ana')).toBe('Ana')
  })
})

describe('remembered names', () => {
  beforeEach(() => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    })
  })

  it('keeps the most recent first, each name once whatever its case', () => {
    rememberName('Ana')
    rememberName('Ben')
    rememberName('ana ')
    expect(loadNames()).toEqual(['ana', 'Ben'])
  })

  it('ignores blanks and keeps at most 8', () => {
    rememberName('   ')
    for (let i = 1; i <= 10; i++) rememberName(`P${i}`)
    expect(loadNames()).toHaveLength(8)
    expect(loadNames()[0]).toBe('P10')
  })

  it('survives garbage in storage', () => {
    localStorage.setItem('ordertaker:names', '{not json')
    expect(loadNames()).toEqual([])
  })
})
