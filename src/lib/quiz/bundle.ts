export class QuizBundleError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'QuizBundleError'
  }
}

export interface QuizAsset {
  ref: string
  offset: number
  length: number
  mime: string
}

export interface QuizOption {
  title: string
  artist: string | null
  cover: string | null
}

export interface QuizVariant {
  clip: string | null
  options: QuizOption[]
  correct: number
}

export interface QuizQuestion {
  type: string
  prompt: string
  variants: QuizVariant[]
}

export interface QuizManifest {
  formatVersion: 1
  title: string
  displayName: string
  expiresAt: number
  clipSeconds: number
  scoring: { base: number; speed: number }
  assets: QuizAsset[]
  questions: QuizQuestion[]
}

export interface QuizBundle {
  manifest: QuizManifest
  assets: Map<string, Blob>
}

const MAGIC = [0x53, 0x51, 0x5a, 0x31]
const ALLOWED_MIME = new Set(['audio/mp4', 'image/jpeg'])

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function str(v: unknown, what: string): string {
  if (typeof v !== 'string') throw new QuizBundleError(`${what} is not a string`)
  return v
}

function optStr(v: unknown, what: string): string | null {
  if (v === null || v === undefined) return null
  return str(v, what)
}

function num(v: unknown, what: string): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    throw new QuizBundleError(`${what} is not a number`)
  }
  return v
}

function int(v: unknown, what: string): number {
  const n = num(v, what)
  if (!Number.isInteger(n) || n < 0) throw new QuizBundleError(`${what} is not a count`)
  return n
}

function parseManifest(raw: unknown): QuizManifest {
  if (!isObject(raw)) throw new QuizBundleError('Manifest is not an object')
  if (raw.formatVersion !== 1) throw new QuizBundleError('Unknown manifest version')
  const scoring = raw.scoring
  if (!isObject(scoring)) throw new QuizBundleError('Missing scoring')
  if (!Array.isArray(raw.assets)) throw new QuizBundleError('Missing assets')
  if (!Array.isArray(raw.questions) || raw.questions.length === 0) {
    throw new QuizBundleError('Missing questions')
  }
  const clipSeconds = num(raw.clipSeconds, 'clipSeconds')
  if (clipSeconds <= 0) throw new QuizBundleError('clipSeconds must be positive')

  const assets: QuizAsset[] = raw.assets.map((a, i) => {
    if (!isObject(a)) throw new QuizBundleError(`Asset ${i} is not an object`)
    return {
      ref: str(a.ref, `assets[${i}].ref`),
      offset: int(a.offset, `assets[${i}].offset`),
      length: int(a.length, `assets[${i}].length`),
      mime: str(a.mime, `assets[${i}].mime`),
    }
  })
  const refs = new Set(assets.map((a) => a.ref))
  const ref = (v: unknown, what: string) => {
    const r = optStr(v, what)
    if (r !== null && !refs.has(r)) throw new QuizBundleError(`${what} names a missing asset`)
    return r
  }

  const questions: QuizQuestion[] = raw.questions.map((q, i) => {
    if (!isObject(q)) throw new QuizBundleError(`Question ${i} is not an object`)
    if (!Array.isArray(q.variants) || q.variants.length === 0) {
      throw new QuizBundleError(`Question ${i} needs variants`)
    }
    const variants: QuizVariant[] = q.variants.map((v, k) => {
      if (!isObject(v)) throw new QuizBundleError(`Variant ${i}.${k} is not an object`)
      if (!Array.isArray(v.options) || v.options.length < 2) {
        throw new QuizBundleError(`Variant ${i}.${k} needs options`)
      }
      const options: QuizOption[] = v.options.map((o, j) => {
        if (!isObject(o)) throw new QuizBundleError(`Option ${i}.${k}.${j} is not an object`)
        return {
          title: str(o.title, `options[${i}.${k}.${j}].title`),
          artist: optStr(o.artist, `options[${i}.${k}.${j}].artist`),
          cover: ref(o.cover, `options[${i}.${k}.${j}].cover`),
        }
      })
      const correct = int(v.correct, `variants[${i}.${k}].correct`)
      if (correct >= options.length) {
        throw new QuizBundleError(`Variant ${i}.${k} has no right answer`)
      }
      return { clip: ref(v.clip, `variants[${i}.${k}].clip`), options, correct }
    })
    return {
      type: str(q.type, `questions[${i}].type`),
      prompt: str(q.prompt, `questions[${i}].prompt`),
      variants,
    }
  })

  return {
    formatVersion: 1,
    title: str(raw.title, 'title'),
    displayName: str(raw.displayName, 'displayName'),
    expiresAt: num(raw.expiresAt, 'expiresAt'),
    clipSeconds,
    scoring: {
      base: num(scoring.base, 'scoring.base'),
      speed: num(scoring.speed, 'scoring.speed'),
    },
    assets,
    questions,
  }
}

export function unpackBundle(plain: Uint8Array<ArrayBuffer>): QuizBundle {
  if (plain.length < 8 || MAGIC.some((b, i) => plain[i] !== b)) {
    throw new QuizBundleError('Not a quiz bundle')
  }
  const view = new DataView(plain.buffer, plain.byteOffset, plain.byteLength)
  const manifestLength = view.getUint32(4, false)
  const dataStart = 8 + manifestLength
  if (dataStart > plain.length) throw new QuizBundleError('Manifest is cut off')

  let raw: unknown
  try {
    raw = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(plain.subarray(8, dataStart)))
  } catch {
    throw new QuizBundleError('Manifest is not valid JSON')
  }
  const manifest = parseManifest(raw)

  const assets = new Map<string, Blob>()
  for (const a of manifest.assets) {
    if (!ALLOWED_MIME.has(a.mime)) throw new QuizBundleError(`Unexpected asset type ${a.mime}`)
    const start = dataStart + a.offset
    const end = start + a.length
    if (end > plain.length) throw new QuizBundleError(`Asset ${a.ref} is cut off`)
    assets.set(a.ref, new Blob([plain.subarray(start, end)], { type: a.mime }))
  }
  return { manifest, assets }
}

export interface AssetUrls {
  get(ref: string | null): string | null
  revoke(): void
}

export function createAssetUrls(assets: Map<string, Blob>): AssetUrls {
  const urls = new Map<string, string>()
  for (const [ref, blob] of assets) urls.set(ref, URL.createObjectURL(blob))
  return {
    get: (ref) => (ref === null ? null : (urls.get(ref) ?? null)),
    revoke() {
      for (const url of urls.values()) URL.revokeObjectURL(url)
      urls.clear()
    },
  }
}

export function scorePoints(
  scoring: { base: number; speed: number },
  clipSeconds: number,
  right: boolean,
  ms: number
): number {
  if (!right) return 0
  return Math.round(scoring.base + scoring.speed * (1 - ms / (clipSeconds * 1000)))
}
