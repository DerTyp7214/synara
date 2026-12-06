import type { QuizManifest, QuizVariant } from './bundle'
import { base64UrlEncode } from './link'

export const AUDIO_MIME = 'audio/mp4'
export const IMAGE_MIME = 'image/jpeg'

export function manifestFixture(overrides: Partial<QuizManifest> = {}): QuizManifest {
  return {
    formatVersion: 1,
    title: 'Friday quiz',
    displayName: 'Ada',
    expiresAt: 1_900_000_000_000,
    clipSeconds: 10,
    scoring: { base: 500, speed: 500 },
    assets: [
      { ref: 'clip-a', offset: 0, length: 3, mime: AUDIO_MIME },
      { ref: 'clip-b', offset: 3, length: 2, mime: AUDIO_MIME },
      { ref: 'cover-a', offset: 5, length: 4, mime: IMAGE_MIME },
    ],
    questions: [
      {
        type: 'GUESS_TITLE',
        prompt: 'Which song is this?',
        variants: [variantFixture('clip-a', 4, 1), variantFixture('clip-b', 3, 2)],
      },
    ],
    ...overrides,
  }
}

export function variantFixture(clip: string | null, optionCount: number, correct: number) {
  return {
    clip,
    options: Array.from({ length: optionCount }, (_, i) => ({
      title: `${clip ?? 'none'} option ${i}`,
      artist: i % 2 === 0 ? `Artist ${i}` : null,
      cover: i === 0 ? 'cover-a' : null,
    })),
    correct,
  } satisfies QuizVariant
}

export function packBundle(
  manifest: unknown,
  data: Uint8Array<ArrayBuffer> = new Uint8Array(9).fill(7)
): Uint8Array<ArrayBuffer> {
  const json = new TextEncoder().encode(JSON.stringify(manifest))
  const out = new Uint8Array(8 + json.length + data.length)
  out.set([0x53, 0x51, 0x5a, 0x31], 0)
  new DataView(out.buffer).setUint32(4, json.length, false)
  out.set(json, 8)
  out.set(data, 8 + json.length)
  return out
}

export function linkFixture(key: Uint8Array<ArrayBuffer>) {
  const enc = new TextEncoder()
  const host = enc.encode('quiz.example.org')
  const instance = enc.encode('inst1')
  const quizId = new Uint8Array(16).fill(9)
  const bytes = new Uint8Array(2 + 2 + 1 + host.length + 1 + instance.length + 16 + 32)
  let pos = 0
  bytes.set([1, 1, 0x1f, 0x90, host.length], pos)
  pos += 5
  bytes.set(host, pos)
  pos += host.length
  bytes[pos++] = instance.length
  bytes.set(instance, pos)
  pos += instance.length
  bytes.set(quizId, pos)
  pos += 16
  bytes.set(key, pos)
  return `#${base64UrlEncode(bytes)}`
}

export async function encryptBundle(
  plain: Uint8Array<ArrayBuffer>,
  key: Uint8Array<ArrayBuffer>
): Promise<Uint8Array<ArrayBuffer>> {
  const nonce = crypto.getRandomValues(new Uint8Array(12))
  const aesKey = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt'])
  const sealed = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aesKey, plain)
  )
  const out = new Uint8Array(12 + sealed.length)
  out.set(nonce, 0)
  out.set(sealed, 12)
  return out
}
