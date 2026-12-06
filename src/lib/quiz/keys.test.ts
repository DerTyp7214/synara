import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { quizKeys } from './keys'
import type { QuizGame } from './state.svelte'

class FakeElement {
  isContentEditable = false
  constructor(private readonly matches: string[] = []) {}
  closest(selector: string) {
    return this.matches.some((m) => selector.split(', ').includes(m)) ? this : null
  }
  hasAttribute() {
    return false
  }
}

beforeAll(() => vi.stubGlobal('HTMLElement', FakeElement))
afterAll(() => vi.unstubAllGlobals())

function fakeGame(overrides: Record<string, unknown> = {}) {
  const game = {
    phase: 'question',
    answered: false,
    question: { order: [2, 0, 3, 1] },
    pick: vi.fn(),
    next: vi.fn(),
    ...overrides,
  }
  return game as typeof game & QuizGame
}

function press(key: string, extra: Partial<KeyboardEvent> = {}) {
  return {
    key,
    defaultPrevented: false,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    isComposing: false,
    repeat: false,
    target: null,
    preventDefault: vi.fn(),
    ...extra,
  } as unknown as KeyboardEvent
}

describe('quizKeys', () => {
  it('maps digit N to the option at position N of the order', () => {
    const game = fakeGame()
    const handler = quizKeys(game)
    handler(press('1'))
    handler(press('2'))
    handler(press('4'))
    expect(game.pick.mock.calls).toEqual([[2], [0], [1]])
  })

  it('ignores digits beyond the option count', () => {
    const game = fakeGame()
    const e = press('5')
    quizKeys(game)(e)
    expect(game.pick).not.toHaveBeenCalled()
    expect(e.preventDefault).not.toHaveBeenCalled()
  })

  it('ignores zero and non-digits', () => {
    const game = fakeGame()
    const handler = quizKeys(game)
    handler(press('0'))
    handler(press('a'))
    expect(game.pick).not.toHaveBeenCalled()
  })

  it('ignores a repeated key press but still consumes it', () => {
    const game = fakeGame()
    const e = press('1', { repeat: true })
    quizKeys(game)(e)
    expect(game.pick).not.toHaveBeenCalled()
    expect(e.preventDefault).toHaveBeenCalled()
  })

  it('ignores digits once the question is answered', () => {
    const game = fakeGame({ answered: true })
    quizKeys(game)(press('1'))
    expect(game.pick).not.toHaveBeenCalled()
  })

  it('ignores modified keys and other phases', () => {
    const game = fakeGame()
    quizKeys(game)(press('1', { ctrlKey: true }))
    quizKeys(fakeGame({ phase: 'score' }))(press('1'))
    expect(game.pick).not.toHaveBeenCalled()
  })

  it('ignores digits typed into an input', () => {
    const game = fakeGame()
    quizKeys(game)(press('1', { target: new FakeElement(['input']) as unknown as EventTarget }))
    expect(game.pick).not.toHaveBeenCalled()
  })

  it('advances with Enter only after answering', () => {
    const open = fakeGame()
    quizKeys(open)(press('Enter'))
    expect(open.next).not.toHaveBeenCalled()
    const done = fakeGame({ answered: true })
    quizKeys(done)(press('Enter'))
    expect(done.next).toHaveBeenCalledTimes(1)
  })
})
