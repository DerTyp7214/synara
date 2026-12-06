import { base64UrlEncode } from './link'

const ACCESS_INFO = 'synara-quiz-access'
const NONCE_LENGTH = 12
const TAG_LENGTH = 16

export class QuizDecryptError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'QuizDecryptError'
  }
}

export async function deriveAccessToken(key: Uint8Array<ArrayBuffer>): Promise<string> {
  const material = await crypto.subtle.importKey('raw', key, 'HKDF', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: new Uint8Array(0),
      info: new TextEncoder().encode(ACCESS_INFO),
    },
    material,
    256
  )
  return base64UrlEncode(new Uint8Array(bits))
}

export async function decryptBundle(
  body: Uint8Array<ArrayBuffer>,
  key: Uint8Array<ArrayBuffer>
): Promise<Uint8Array<ArrayBuffer>> {
  if (body.length < NONCE_LENGTH + TAG_LENGTH) throw new QuizDecryptError('Bundle is too short')
  const nonce = body.subarray(0, NONCE_LENGTH)
  const sealed = body.subarray(NONCE_LENGTH)
  const aesKey = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['decrypt'])
  try {
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, aesKey, sealed)
    return new Uint8Array(plain)
  } catch {
    throw new QuizDecryptError('Bundle could not be decrypted')
  }
}
