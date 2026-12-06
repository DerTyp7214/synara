import type { QuizErrorKind } from './api'
import type { LoadStep } from './state.svelte'

export interface ErrorCopy {
  title: string
  body: string
  retry: boolean
  openInApp: boolean
}

export const ERROR_COPY: Record<QuizErrorKind, ErrorCopy> = {
  expired: {
    title: 'This quiz has ended',
    body: 'Whoever sent it closed it, or it ran out. Ask them for a new link.',
    retry: false,
    openInApp: false,
  },
  offline: {
    title: 'Can’t reach the quiz right now',
    body: 'The music server behind this quiz is offline at the moment. Try again in a little while.',
    retry: true,
    openInApp: false,
  },
  unsupported: {
    title: 'This server can’t run quizzes',
    body: 'The music server behind this quiz doesn’t support quizzes yet. Let whoever sent it know.',
    retry: false,
    openInApp: false,
  },
  badLink: {
    title: 'This link doesn’t work',
    body: 'Part of it may be missing. Ask whoever sent it to send it again.',
    retry: false,
    openInApp: false,
  },
  insecure: {
    title: 'This quiz only opens in the app',
    body: 'The music server behind it has no secure connection, so a browser can’t reach it. Open it in Synara instead.',
    retry: false,
    openInApp: true,
  },
  full: {
    title: 'This quiz is full',
    body: 'It has reached its player limit, so no more scores can be added.',
    retry: false,
    openInApp: false,
  },
  tooFast: {
    title: 'Your score wasn’t accepted',
    body: 'The answers came in faster than the clips could play.',
    retry: false,
    openInApp: false,
  },
  session: {
    title: 'Your score didn’t send',
    body: 'The quiz session ran out. Try again to send it with a fresh one.',
    retry: true,
    openInApp: false,
  },
  failed: {
    title: 'Something went wrong',
    body: 'The quiz didn’t answer as expected. Try again in a little while.',
    retry: true,
    openInApp: false,
  },
}

export const STEP_LABELS: Record<LoadStep, string> = {
  find: 'Finding the quiz',
  download: 'Downloading clips',
  unlock: 'Unlocking',
  prepare: 'Getting the clips ready',
}

export function formatMb(bytes: number) {
  return (bytes / 1_000_000).toFixed(1)
}

export function downloadDetail(received: number, total: number | null) {
  return total ? `${formatMb(received)} of ${formatMb(total)} MB` : `${formatMb(received)} MB`
}

export function clipsDetail(ready: number, count: number) {
  return count === 1 ? '1 clip' : `${ready === count ? count : `${ready} of ${count}`} clips`
}

export function quizFacts(questionCount: number, clipSeconds: number) {
  return `${questionCount} ${questionCount === 1 ? 'question' : 'questions'} · ${clipSeconds}-second clips`
}

export function formatEndDate(epochMs: number) {
  return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'long' }).format(
    new Date(epochMs)
  )
}

export const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

export function keyHint(optionCount: number) {
  return `Keys 1 to ${Math.min(optionCount, 9)} work too.`
}
