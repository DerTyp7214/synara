import { afterEach, describe, expect, it, vi } from 'vitest'
import { randomIndex, shuffled } from './shuffle'

afterEach(() => vi.restoreAllMocks())

describe('shuffled', () => {
  it.each([0, 1, 2, 3, 4, 9, 50])('returns a permutation of 0..%i-1', (n) => {
    for (let run = 0; run < 50; run++) {
      const order = shuffled(n)
      expect(order).toHaveLength(n)
      expect([...order].sort((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, i) => i))
    }
  })

  it('puts every value at every position about equally often', () => {
    const n = 4
    const runs = 20000
    const counts = Array.from({ length: n }, () => new Array<number>(n).fill(0))
    for (let run = 0; run < runs; run++) {
      shuffled(n).forEach((value, position) => counts[position][value]++)
    }
    const expected = runs / n
    for (const row of counts) {
      for (const count of row) {
        expect(count).toBeGreaterThan(expected * 0.8)
        expect(count).toBeLessThan(expected * 1.2)
      }
    }
  })
})

describe('randomIndex', () => {
  it.each([1, 2, 3, 7, 100, 65536])('stays within range for n=%i', (n) => {
    for (let run = 0; run < 500; run++) {
      const value = randomIndex(n)
      expect(Number.isInteger(value)).toBe(true)
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(n)
    }
  })

  it('retries while the sample is at or above the unbiased limit', () => {
    const n = 10
    const limit = 0x100000000 - (0x100000000 % n)
    const samples = [0xffffffff, limit, limit + 3, 7]
    const spy = vi.spyOn(crypto, 'getRandomValues').mockImplementation(((buf: Uint32Array) => {
      buf[0] = samples.shift() as number
      return buf
    }) as typeof crypto.getRandomValues)
    expect(randomIndex(n)).toBe(7 % n)
    expect(spy).toHaveBeenCalledTimes(4)
    expect(samples).toHaveLength(0)
  })

  it('accepts the largest sample below the limit', () => {
    const n = 10
    const limit = 0x100000000 - (0x100000000 % n)
    const spy = vi.spyOn(crypto, 'getRandomValues').mockImplementation(((buf: Uint32Array) => {
      buf[0] = limit - 1
      return buf
    }) as typeof crypto.getRandomValues)
    expect(randomIndex(n)).toBe((limit - 1) % n)
    expect(spy).toHaveBeenCalledTimes(1)
  })
})
