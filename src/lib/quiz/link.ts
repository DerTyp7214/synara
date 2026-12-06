export class QuizLinkError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'QuizLinkError'
  }
}

export interface QuizLink {
  version: 1
  tls: boolean
  host: string
  port: number
  instanceId: string
  quizId: Uint8Array<ArrayBuffer>
  quizIdHex: string
  key: Uint8Array<ArrayBuffer>
  fragment: string
  baseUrl: string
}

const QUIZ_ID_LENGTH = 16
const KEY_LENGTH = 32
const HOST_PATTERN =
  /^(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*|\[[0-9A-Fa-f:.]+\])$/
const INSTANCE_PATTERN = /^[A-Za-z0-9._~-]+$/

export function base64UrlEncode(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function base64UrlDecode(text: string): Uint8Array<ArrayBuffer> {
  if (!/^[A-Za-z0-9_-]*$/.test(text) || text.length % 4 === 1) {
    throw new QuizLinkError('Not base64url')
  }
  const padded = text.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((text.length + 3) % 4)
  const binary = atob(padded)
  const out = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i)
  return out
}

export function toHex(bytes: Uint8Array): string {
  let hex = ''
  for (let i = 0; i < bytes.length; i++) hex += bytes[i].toString(16).padStart(2, '0')
  return hex
}

const utf8 = new TextDecoder('utf-8', { fatal: true })

export function parseQuizLink(rawFragment: string): QuizLink {
  const fragment = rawFragment.startsWith('#') ? rawFragment.slice(1) : rawFragment
  if (!fragment) throw new QuizLinkError('Empty link')
  const bytes = base64UrlDecode(fragment)

  let pos = 0
  const need = (n: number) => {
    if (pos + n > bytes.length) throw new QuizLinkError('Link is too short')
  }
  const u8 = () => {
    need(1)
    return bytes[pos++]
  }
  const take = (n: number) => {
    need(n)
    const slice = bytes.slice(pos, pos + n)
    pos += n
    return slice
  }
  const text = (n: number) => {
    try {
      return utf8.decode(take(n))
    } catch (e) {
      if (e instanceof QuizLinkError) throw e
      throw new QuizLinkError('Invalid text in link')
    }
  }

  const version = u8()
  if (version !== 1) throw new QuizLinkError(`Unknown link version ${version}`)
  const flags = u8()
  const tls = (flags & 1) === 1
  const port = (u8() << 8) | u8()
  if (port === 0) throw new QuizLinkError('Invalid port')
  const hostLen = u8()
  if (hostLen === 0) throw new QuizLinkError('Missing host')
  const host = text(hostLen)
  if (!HOST_PATTERN.test(host)) throw new QuizLinkError('Invalid host')
  const instLen = u8()
  if (instLen === 0) throw new QuizLinkError('Missing instance id')
  const instanceId = text(instLen)
  if (!INSTANCE_PATTERN.test(instanceId)) throw new QuizLinkError('Invalid instance id')
  const quizId = take(QUIZ_ID_LENGTH)
  const key = take(KEY_LENGTH)
  if (pos !== bytes.length) throw new QuizLinkError('Trailing bytes in link')

  const baseUrl = `${tls ? 'https' : 'http'}://${host}:${port}/${instanceId}`
  try {
    new URL(baseUrl)
  } catch {
    throw new QuizLinkError('Invalid server address')
  }

  return {
    version: 1,
    tls,
    host,
    port,
    instanceId,
    quizId,
    quizIdHex: toHex(quizId),
    key,
    fragment,
    baseUrl,
  }
}

export function isReachableFrom(link: QuizLink, pageProtocol: string): boolean {
  return link.tls || pageProtocol !== 'https:'
}
