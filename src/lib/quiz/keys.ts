import type { QuizGame } from './state.svelte'

export const MAX_KEY_OPTIONS = 9

function ignoredTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  if (target.closest('input, textarea, select')) return true
  const control = target.closest('a, button')
  return control !== null && !control.hasAttribute('data-quiz-option')
}

export function quizKeys(game: QuizGame) {
  return (e: KeyboardEvent) => {
    if (game.phase !== 'question' || e.defaultPrevented) return
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.isComposing) return
    if (ignoredTarget(e.target)) return
    const q = game.question
    if (!q) return
    if (/^[1-9]$/.test(e.key)) {
      const option = Number(e.key) - 1
      if (option >= q.options.length || option >= MAX_KEY_OPTIONS) return
      e.preventDefault()
      if (!e.repeat && !game.answered) game.pick(option)
      return
    }
    if (e.key === 'Enter' || e.key === ' ') {
      if (!game.answered) return
      e.preventDefault()
      if (!e.repeat) game.next()
    }
  }
}
