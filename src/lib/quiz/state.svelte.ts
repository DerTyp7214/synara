import {
  QuizApiError,
  downloadBundle,
  postResult,
  type QuizAnswer,
  type QuizErrorKind,
  type QuizResult,
} from './api'
import {
  QuizBundleError,
  createAssetUrls,
  scorePoints,
  unpackBundle,
  type AssetUrls,
  type QuizManifest,
  type QuizOption,
} from './bundle'
import { QuizDecryptError, decryptBundle, deriveAccessToken } from './crypto'
import { randomIndex, shuffled } from './shuffle'
import { QuizLinkError, isReachableFrom, parseQuizLink, type QuizLink } from './link'

export type QuizPhase = 'loading' | 'ready' | 'name' | 'question' | 'score' | 'error'
export type SubmitState = 'idle' | 'sending' | 'sent' | 'failed'
export type ShareOutcome = 'shared' | 'copied' | 'failed' | 'cancelled'

export const NAME_MAX = 24
export const LOAD_STEPS = ['find', 'download', 'unlock', 'prepare'] as const
export type LoadStep = (typeof LOAD_STEPS)[number]

const PREPARE_TIMEOUT_MS = 6000
const FIXED_ORDER_TYPES = new Set(['LISTEN_TIME_OF_DAY'])

export interface PlayedQuestion {
  type: string
  prompt: string
  clip: string | null
  options: QuizOption[]
  correct: number
  order: number[]
  variant: number
}

function silentWav(): Blob {
  const samples = 800
  const buf = new ArrayBuffer(44 + samples * 2)
  const v = new DataView(buf)
  const ascii = (at: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(at + i, s.charCodeAt(i))
  }
  ascii(0, 'RIFF')
  v.setUint32(4, 36 + samples * 2, true)
  ascii(8, 'WAVE')
  ascii(12, 'fmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, 1, true)
  v.setUint32(24, 8000, true)
  v.setUint32(28, 16000, true)
  v.setUint16(32, 2, true)
  v.setUint16(34, 16, true)
  ascii(36, 'data')
  v.setUint32(40, samples * 2, true)
  return new Blob([buf], { type: 'audio/wav' })
}

function preloadClip(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const a = new Audio()
    let settled = false
    const finish = (ok: boolean) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      a.removeAttribute('src')
      a.load()
      resolve(ok)
    }
    const timer = setTimeout(() => finish(false), PREPARE_TIMEOUT_MS)
    a.preload = 'auto'
    a.addEventListener('canplaythrough', () => finish(true), { once: true })
    a.addEventListener('error', () => finish(false), { once: true })
    a.src = url
    a.load()
  })
}

export class QuizGame {
  phase = $state<QuizPhase>('loading')
  step = $state<LoadStep>('find')
  received = $state(0)
  total = $state<number | null>(null)
  clipsReady = $state(0)
  clipCount = $state(0)
  error = $state<QuizErrorKind | null>(null)
  manifest = $state.raw<QuizManifest | null>(null)
  played = $state.raw<PlayedQuestion[]>([])

  name = $state('')
  index = $state(0)
  answers = $state.raw<QuizAnswer[]>([])
  points = $state.raw<number[]>([])
  picked = $state<number | null>(null)
  elapsed = $state(0)
  clipStarted = $state(false)
  readonly reducedMotion =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

  submit = $state<SubmitState>('idle')
  submitError = $state<QuizErrorKind | null>(null)
  result = $state.raw<QuizResult | null>(null)

  link: QuizLink | null = null
  private token = ''
  private session = ''
  private urls: AssetUrls | null = null
  private audio: HTMLAudioElement | null = null
  private unlockUrl: string | null = null
  private controller = new AbortController()
  private raf = 0
  private startedAt = 0
  private round = 0
  private destroyed = false

  get question(): PlayedQuestion | null {
    return this.played[this.index] ?? null
  }
  get questionCount() {
    return this.manifest?.questions.length ?? 0
  }
  get limitMs() {
    return (this.manifest?.clipSeconds ?? 0) * 1000
  }
  get runningScore() {
    return this.points.reduce((a, b) => a + b, 0)
  }
  get rightCount() {
    return this.answers.filter((_, i) => this.wasRight(i)).length
  }
  get finalScore() {
    return this.result?.score ?? this.runningScore
  }
  get finalRight() {
    return this.result?.rightCount ?? this.rightCount
  }
  get secondsLeft() {
    return Math.max(0, Math.ceil((this.limitMs - this.elapsed) / 1000))
  }
  get countdown() {
    if (!this.limitMs) return 1
    if (this.reducedMotion) return (this.secondsLeft * 1000) / this.limitMs
    return 1 - this.elapsed / this.limitMs
  }
  get answered() {
    return this.picked !== null
  }
  get isLast() {
    return this.index >= this.questionCount - 1
  }
  get progress() {
    if (this.step === 'find') return 0.04
    if (this.step === 'download') {
      const frac = this.total ? Math.min(1, this.received / this.total) : 0.5
      return 0.08 + frac * 0.7
    }
    if (this.step === 'unlock') return 0.82
    if (this.phase !== 'loading') return 1
    return 0.86 + (this.clipCount ? (this.clipsReady / this.clipCount) * 0.14 : 0.14)
  }
  get deepLink() {
    return this.link ? `synara://quiz#${this.link.fragment}` : null
  }

  wasRight(i: number) {
    const answer = this.answers[i]
    return answer !== undefined && answer.option === this.played[i]?.correct
  }

  url(ref: string | null) {
    return this.urls?.get(ref) ?? null
  }

  stepIndex(step: LoadStep = this.step) {
    return LOAD_STEPS.indexOf(step)
  }

  async load(hash: string, protocol: string) {
    this.reset()
    try {
      this.link = parseQuizLink(hash)
    } catch (e) {
      this.fail(e instanceof QuizLinkError ? 'badLink' : 'failed')
      return
    }
    if (!isReachableFrom(this.link, protocol)) {
      this.fail('insecure')
      return
    }
    const link = this.link
    const signal = this.controller.signal
    try {
      this.step = 'find'
      this.token = await deriveAccessToken(link.key)
      const downloaded = await downloadBundle(link, this.token, {
        signal,
        onProgress: (received, total) => {
          this.step = 'download'
          this.received = received
          this.total = total
        },
      })
      this.session = downloaded.session
      this.step = 'unlock'
      const plain = await decryptBundle(downloaded.body, link.key)
      const bundle = unpackBundle(plain)
      if (this.destroyed) return
      this.urls = createAssetUrls(bundle.assets)
      this.manifest = bundle.manifest
      this.played = bundle.manifest.questions.map((q) => {
        const variant = randomIndex(q.variants.length)
        const v = q.variants[variant]
        const order = FIXED_ORDER_TYPES.has(q.type)
          ? v.options.map((_, i) => i)
          : shuffled(v.options.length)
        return {
          type: q.type,
          prompt: q.prompt,
          clip: v.clip,
          options: v.options,
          correct: v.correct,
          order,
          variant,
        }
      })
      this.step = 'prepare'
      const clips = this.played
        .map((q) => q.clip)
        .filter((c, n, all): c is string => c !== null && all.indexOf(c) === n)
      this.clipCount = clips.length
      this.clipsReady = 0
      await Promise.all(
        clips.map(async (ref) => {
          const url = this.urls?.get(ref)
          if (url) await preloadClip(url)
          this.clipsReady++
        })
      )
      if (this.destroyed) return
      this.phase = 'ready'
    } catch (e) {
      if (signal.aborted) return
      if (e instanceof QuizApiError) this.fail(e.kind)
      else if (e instanceof QuizDecryptError || e instanceof QuizBundleError) this.fail('badLink')
      else this.fail('failed')
    }
  }

  retry() {
    if (typeof location === 'undefined') return
    this.load(location.hash, location.protocol)
  }

  letsGo() {
    if (this.phase !== 'ready') return
    if (!this.audio) this.audio = new Audio()
    this.audio.preload = 'auto'
    this.unlockUrl = URL.createObjectURL(silentWav())
    this.audio.src = this.unlockUrl
    this.audio.play().catch(() => {})
    this.phase = 'name'
  }

  get nameValid() {
    const n = this.name.trim()
    return n.length > 0 && n.length <= NAME_MAX
  }

  begin() {
    if (this.phase !== 'name' || !this.nameValid) return
    this.name = this.name.trim()
    this.answers = []
    this.points = []
    this.index = 0
    this.phase = 'question'
    this.startQuestion()
  }

  private startQuestion() {
    this.picked = null
    this.elapsed = 0
    this.clipStarted = false
    this.startedAt = 0
    cancelAnimationFrame(this.raf)
    const clip = this.url(this.question?.clip ?? null)
    const audio = this.audio
    const round = ++this.round
    const startClock = () => {
      if (round !== this.round || this.startedAt) return
      this.startedAt = performance.now()
      this.clipStarted = true
      this.tick()
    }
    if (clip && audio) {
      audio.pause()
      audio.src = clip
      audio.currentTime = 0
      audio.addEventListener('playing', startClock, { once: true })
      audio.play().catch(startClock)
      setTimeout(startClock, 1500)
    } else {
      startClock()
    }
  }

  private tick = () => {
    if (this.phase !== 'question' || this.picked !== null || this.destroyed) return
    this.elapsed = Math.min(performance.now() - this.startedAt, this.limitMs)
    if (this.elapsed >= this.limitMs) {
      this.record(-1, this.limitMs)
      return
    }
    this.raf = requestAnimationFrame(this.tick)
  }

  pick(option: number) {
    if (this.phase !== 'question' || this.picked !== null || !this.clipStarted) return
    const ms = Math.round(Math.min(Math.max(performance.now() - this.startedAt, 0), this.limitMs))
    this.record(option, ms)
  }

  private record(option: number, ms: number) {
    const q = this.question
    const m = this.manifest
    if (!q || !m) return
    cancelAnimationFrame(this.raf)
    this.audio?.pause()
    this.elapsed = ms
    this.picked = option
    const right = option === q.correct
    this.answers = [...this.answers, { variant: q.variant, option, ms: Math.round(ms) }]
    this.points = [...this.points, scorePoints(m.scoring, m.clipSeconds, right, ms)]
  }

  next() {
    if (this.phase !== 'question' || this.picked === null) return
    if (this.isLast) {
      this.phase = 'score'
      this.sendResult()
      return
    }
    this.index++
    this.startQuestion()
  }

  async sendResult() {
    if (this.submit === 'sent' || this.submit === 'sending') return
    const link = this.link
    if (!link) return
    this.submit = 'sending'
    this.submitError = null
    try {
      const { result, session } = await postResult(
        link,
        this.token,
        this.session,
        { name: this.name, answers: this.answers },
        {
          signal: this.controller.signal,
          refreshSession: async () =>
            (await downloadBundle(link, this.token, { signal: this.controller.signal })).session,
        }
      )
      this.session = session
      this.result = result
      this.submit = 'sent'
    } catch (e) {
      if (this.controller.signal.aborted) return
      this.submitError = e instanceof QuizApiError ? e.kind : 'failed'
      this.submit = 'failed'
    }
  }

  get canRetrySubmit() {
    return (
      this.submit === 'failed' &&
      (this.submitError === 'offline' ||
        this.submitError === 'failed' ||
        this.submitError === 'session')
    )
  }

  shareText() {
    const m = this.manifest
    if (!m) return ''
    return `I scored ${this.finalScore} points (${this.finalRight} of ${this.questionCount} right) on ${m.displayName}'s Synara quiz "${m.title}".`
  }

  async share(): Promise<ShareOutcome> {
    const text = this.shareText()
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ text })
        return 'shared'
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled'
      }
    }
    try {
      await navigator.clipboard.writeText(text)
      return 'copied'
    } catch {
      return 'failed'
    }
  }

  private fail(kind: QuizErrorKind) {
    this.error = kind
    this.phase = 'error'
  }

  private reset() {
    this.controller.abort()
    this.controller = new AbortController()
    this.urls?.revoke()
    this.urls = null
    this.phase = 'loading'
    this.step = 'find'
    this.received = 0
    this.total = null
    this.clipsReady = 0
    this.clipCount = 0
    this.error = null
    this.manifest = null
    this.played = []
    this.link = null
  }

  destroy() {
    this.destroyed = true
    this.controller.abort()
    cancelAnimationFrame(this.raf)
    if (this.audio) {
      this.audio.pause()
      this.audio.removeAttribute('src')
      this.audio.load()
    }
    this.urls?.revoke()
    this.urls = null
    if (this.unlockUrl) URL.revokeObjectURL(this.unlockUrl)
    this.unlockUrl = null
  }
}
