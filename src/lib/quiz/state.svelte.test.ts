import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { QuizManifest } from './bundle'
import { scorePoints } from './bundle'
import { QuizGame } from './state.svelte'
import {
  encryptBundle,
  linkFixture,
  manifestFixture,
  packBundle,
  variantFixture,
} from './test-fixtures'

const KEY = new Uint8Array(32).map((_, i) => i + 1)

function questionsManifest(): QuizManifest {
  const base = manifestFixture()
  return {
    ...base,
    questions: [
      {
        type: 'GUESS_TITLE',
        prompt: 'first',
        variants: [variantFixture('clip-a', 4, 1), variantFixture('clip-b', 3, 2)],
      },
      {
        type: 'LISTEN_TIME_OF_DAY',
        prompt: 'second',
        variants: [variantFixture('clip-a', 6, 4)],
      },
      {
        type: 'GUESS_ARTIST',
        prompt: 'third',
        variants: [variantFixture('clip-b', 5, 0), variantFixture(null, 5, 3)],
      },
    ],
  }
}

let body: Uint8Array<ArrayBuffer>
let now = 0
let frame: FrameRequestCallback | null = null

class StubAudio {
  preload = ''
  src = ''
  currentTime = 0
  private listeners = new Map<string, () => void>()
  addEventListener(type: string, fn: () => void) {
    this.listeners.set(type, fn)
  }
  removeAttribute() {}
  pause() {}
  play() {
    return Promise.resolve()
  }
  load() {
    this.listeners.get('canplaythrough')?.()
  }
}

async function loadedGame() {
  const game = new QuizGame()
  await game.load(linkFixture(KEY), 'https:')
  expect(game.phase).toBe('ready')
  return game
}

async function started() {
  const game = await loadedGame()
  game.phase = 'name'
  game.name = 'Bob'
  game.begin()
  return game
}

function mockRandom(value: number) {
  return vi.spyOn(crypto, 'getRandomValues').mockImplementation(((buf: Uint32Array) => {
    buf[0] = value
    return buf
  }) as typeof crypto.getRandomValues)
}

beforeEach(async () => {
  body = await encryptBundle(packBundle(questionsManifest()), KEY)
  now = 1000
  frame = null
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  vi.stubGlobal('Audio', StubAudio)
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn((cb: FrameRequestCallback) => {
      frame = cb
      return 1
    })
  )
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(body, { headers: { 'X-Quiz-Session': 'session-1' } }))
  )
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('QuizGame.load selection', () => {
  it('picks a valid variant per question and uses that variant data', async () => {
    const manifest = questionsManifest()
    for (let run = 0; run < 20; run++) {
      const game = await loadedGame()
      expect(game.played).toHaveLength(manifest.questions.length)
      game.played.forEach((p, i) => {
        const q = manifest.questions[i]
        expect(p.variant).toBeGreaterThanOrEqual(0)
        expect(p.variant).toBeLessThan(q.variants.length)
        const v = q.variants[p.variant]
        expect(p.type).toBe(q.type)
        expect(p.prompt).toBe(q.prompt)
        expect(p.clip).toBe(v.clip)
        expect(p.options).toEqual(v.options)
        expect(p.correct).toBe(v.correct)
      })
    }
  })

  it('makes the order a permutation of the chosen variant options', async () => {
    for (let run = 0; run < 20; run++) {
      const game = await loadedGame()
      for (const p of game.played) {
        expect([...p.order].sort((a, b) => a - b)).toEqual(p.options.map((_, i) => i))
      }
    }
  })

  it('keeps the identity order for time of day questions', async () => {
    for (let run = 0; run < 30; run++) {
      const game = await loadedGame()
      expect(game.played[1].order).toEqual([0, 1, 2, 3, 4, 5])
    }
  })

  it('shuffles the order of other question types', async () => {
    let shuffledOnce = false
    for (let run = 0; run < 30 && !shuffledOnce; run++) {
      const game = await loadedGame()
      shuffledOnce = game.played[0].order.some((o, i) => o !== i)
    }
    expect(shuffledOnce).toBe(true)
  })

  it('varies the variant across loads', async () => {
    const seen = new Set<number>()
    for (let run = 0; run < 40; run++) {
      const game = await loadedGame()
      seen.add(game.played[0].variant)
    }
    expect(seen).toEqual(new Set([0, 1]))
  })

  it('follows the random source when choosing variants', async () => {
    mockRandom(0)
    const first = await loadedGame()
    expect(first.played.map((p) => p.variant)).toEqual([0, 0, 0])
    expect(first.played[0].clip).toBe('clip-a')
    mockRandom(1)
    const second = await loadedGame()
    expect(second.played.map((p) => p.variant)).toEqual([1, 0, 1])
    expect(second.played[0].clip).toBe('clip-b')
    expect(second.played[0].correct).toBe(2)
    expect(second.played[2].clip).toBeNull()
  })
})

describe('QuizGame answers', () => {
  it('records variant, original option index and elapsed ms', async () => {
    mockRandom(1)
    const game = await started()
    now = 1000 + 3000
    game.pick(2)
    expect(game.answers).toEqual([{ variant: 1, option: 2, ms: 3000 }])
    expect(game.picked).toBe(2)
    expect(game.wasRight(0)).toBe(true)
    expect(game.rightCount).toBe(1)
    expect(game.points).toEqual([scorePoints(game.manifest!.scoring, 10, true, 3000)])
  })

  it('judges the answer against the played variant', async () => {
    mockRandom(0)
    const first = await started()
    now = 1500
    first.pick(2)
    expect(first.wasRight(0)).toBe(false)
    expect(first.rightCount).toBe(0)
    expect(first.points).toEqual([0])

    now = 1000
    const second = await started()
    now = 1500
    second.pick(1)
    expect(second.answers[0]).toEqual({ variant: 0, option: 1, ms: 500 })
    expect(second.wasRight(0)).toBe(true)
  })

  it('records a timeout as option -1 at the full limit', async () => {
    mockRandom(0)
    const game = await started()
    expect(frame).not.toBeNull()
    now = 1000 + 10_000
    frame!(now)
    expect(game.answers).toEqual([{ variant: 0, option: -1, ms: 10_000 }])
    expect(game.wasRight(0)).toBe(false)
    expect(game.points).toEqual([0])
  })

  it('ignores a second pick for the same question', async () => {
    mockRandom(0)
    const game = await started()
    now = 1200
    game.pick(1)
    now = 1300
    game.pick(0)
    expect(game.answers).toHaveLength(1)
  })

  it('counts right answers across questions with their own variants', async () => {
    mockRandom(1)
    const game = await started()
    now = 2000
    game.pick(2)
    game.next()
    expect(game.index).toBe(1)
    now = 2500
    game.pick(4)
    game.next()
    now = 3000
    game.pick(1)
    expect(game.answers.map((a) => [a.variant, a.option])).toEqual([
      [1, 2],
      [0, 4],
      [1, 1],
    ])
    expect(game.wasRight(0)).toBe(true)
    expect(game.wasRight(1)).toBe(true)
    expect(game.wasRight(2)).toBe(false)
    expect(game.rightCount).toBe(2)
  })
})
