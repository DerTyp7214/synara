import type { QuizLink } from './link'

export type QuizErrorKind =
  | 'badLink'
  | 'insecure'
  | 'expired'
  | 'offline'
  | 'unsupported'
  | 'tooFast'
  | 'full'
  | 'session'
  | 'failed'

export class QuizApiError extends Error {
  readonly kind: QuizErrorKind
  readonly status: number | null

  constructor(kind: QuizErrorKind, status: number | null, message?: string) {
    super(message ?? kind)
    this.name = 'QuizApiError'
    this.kind = kind
    this.status = status
  }
}

export interface DownloadedBundle {
  body: Uint8Array<ArrayBuffer>
  session: string
}

export interface QuizAnswer {
  variant: number
  option: number
  ms: number
}

export interface QuizResult {
  score: number
  rightCount: number
  points: number[]
}

const SESSION_HEADER = 'X-Quiz-Session'

function quizUrl(link: QuizLink, path: 'bundle' | 'result') {
  return `${link.baseUrl}/quiz/${link.quizIdHex}/${path}`
}

function kindForStatus(status: number): QuizErrorKind {
  switch (status) {
    case 404:
      return 'expired'
    case 410:
      return 'full'
    case 422:
      return 'tooFast'
    case 501:
      return 'unsupported'
    case 502:
    case 503:
    case 504:
      return 'offline'
    default:
      return 'failed'
  }
}

function isAbort(e: unknown) {
  return e instanceof DOMException && e.name === 'AbortError'
}

function delay(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason)
    const t = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      clearTimeout(t)
      reject(signal?.reason)
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

async function readAll(
  res: Response,
  onProgress?: (received: number, total: number | null) => void
): Promise<Uint8Array<ArrayBuffer>> {
  const lengthHeader = Number(res.headers.get('Content-Length'))
  const total = Number.isFinite(lengthHeader) && lengthHeader > 0 ? lengthHeader : null
  onProgress?.(0, total)
  if (!res.body) {
    const buf = new Uint8Array(await res.arrayBuffer())
    onProgress?.(buf.length, total)
    return buf
  }
  const reader = res.body.getReader()
  const chunks: Uint8Array[] = []
  let received = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    received += value.length
    onProgress?.(received, total)
  }
  const out = new Uint8Array(received)
  let pos = 0
  for (const c of chunks) {
    out.set(c, pos)
    pos += c.length
  }
  return out
}

export async function downloadBundle(
  link: QuizLink,
  token: string,
  opts: {
    signal?: AbortSignal
    onProgress?: (received: number, total: number | null) => void
  } = {}
): Promise<DownloadedBundle> {
  let res: Response
  try {
    res = await fetch(quizUrl(link, 'bundle'), {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: opts.signal,
    })
  } catch (e) {
    if (isAbort(e)) throw e
    throw new QuizApiError('offline', null, 'Network error')
  }
  if (!res.ok) throw new QuizApiError(kindForStatus(res.status), res.status)
  const session = res.headers.get(SESSION_HEADER)
  if (!session) throw new QuizApiError('failed', res.status, 'Missing session header')
  try {
    const body = await readAll(res, opts.onProgress)
    return { body, session }
  } catch (e) {
    if (isAbort(e)) throw e
    throw new QuizApiError('offline', null, 'Download interrupted')
  }
}

function retryAfterMs(res: Response) {
  const header = res.headers.get('Retry-After')
  if (!header) return 5000
  const seconds = Number(header)
  const ms = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(header) - Date.now()
  if (!Number.isFinite(ms)) return 5000
  return Math.min(Math.max(ms, 1000), 120_000)
}

const NETWORK_RETRIES = 5
const RATE_LIMIT_RETRIES = 5

export async function postResult(
  link: QuizLink,
  token: string,
  session: string,
  payload: { name: string; answers: QuizAnswer[] },
  opts: {
    signal?: AbortSignal
    refreshSession: () => Promise<string>
  }
): Promise<{ result: QuizResult; session: string }> {
  let currentSession = session
  let refreshed = false
  let networkFailures = 0
  let rateLimited = 0
  const body = JSON.stringify(payload)

  for (;;) {
    let res: Response
    try {
      res = await fetch(quizUrl(link, 'result'), {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Quiz-Session': currentSession,
          'Content-Type': 'application/json',
        },
        body,
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: opts.signal,
      })
    } catch (e) {
      if (isAbort(e)) throw e
      networkFailures++
      if (networkFailures > NETWORK_RETRIES) {
        throw new QuizApiError('offline', null, 'Network error')
      }
      await delay(Math.min(1000 * 2 ** (networkFailures - 1), 16_000), opts.signal)
      continue
    }

    if (res.ok) {
      let data: unknown
      try {
        data = await res.json()
      } catch {
        throw new QuizApiError('failed', res.status, 'Invalid result response')
      }
      const r = data as Partial<QuizResult>
      if (
        typeof r?.score !== 'number' ||
        typeof r.rightCount !== 'number' ||
        !Array.isArray(r.points)
      ) {
        throw new QuizApiError('failed', res.status, 'Invalid result response')
      }
      return {
        result: { score: r.score, rightCount: r.rightCount, points: r.points.map(Number) },
        session: currentSession,
      }
    }

    if (res.status === 409) {
      if (refreshed) throw new QuizApiError('session', 409)
      refreshed = true
      currentSession = await opts.refreshSession()
      continue
    }
    if (res.status === 429) {
      rateLimited++
      if (rateLimited > RATE_LIMIT_RETRIES) throw new QuizApiError('failed', 429)
      await delay(retryAfterMs(res), opts.signal)
      continue
    }
    throw new QuizApiError(kindForStatus(res.status), res.status)
  }
}
