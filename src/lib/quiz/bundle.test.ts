import { describe, expect, it } from 'vitest'
import { QuizBundleError, scorePoints, unpackBundle } from './bundle'
import { manifestFixture, packBundle, variantFixture } from './test-fixtures'

function unpack(manifest: unknown, data?: Uint8Array<ArrayBuffer>) {
  return unpackBundle(packBundle(manifest, data))
}

function withVariants(variants: unknown[]) {
  const m = manifestFixture()
  return { ...m, questions: [{ ...m.questions[0], variants }] }
}

describe('unpackBundle manifest', () => {
  it('accepts a manifest with several variants', async () => {
    const bundle = unpack(manifestFixture())
    expect(bundle.manifest.questions[0].variants).toHaveLength(2)
    expect(bundle.manifest.questions[0].variants[1].correct).toBe(2)
    expect([...bundle.assets.keys()]).toEqual(['clip-a', 'clip-b', 'cover-a'])
    const clip = bundle.assets.get('clip-b')!
    expect(clip.type).toBe('audio/mp4')
    expect([...new Uint8Array(await clip.arrayBuffer())]).toEqual([7, 7])
  })

  it('accepts a variant without a clip and options without artist or cover', () => {
    const bundle = unpack(withVariants([variantFixture(null, 2, 0)]))
    expect(bundle.manifest.questions[0].variants[0].clip).toBeNull()
  })

  it('rejects a question without variants', () => {
    expect(() => unpack(withVariants([]))).toThrow(QuizBundleError)
  })

  it('rejects a question without a variants array', () => {
    const m = manifestFixture()
    const q = { type: m.questions[0].type, prompt: m.questions[0].prompt }
    expect(() => unpack({ ...m, questions: [q] })).toThrow('needs variants')
  })

  it('rejects a manifest without questions', () => {
    expect(() => unpack(manifestFixture({ questions: [] }))).toThrow('Missing questions')
  })

  it('rejects a variant with fewer than two options', () => {
    expect(() => unpack(withVariants([variantFixture('clip-a', 1, 0)]))).toThrow('needs options')
  })

  it('rejects a correct index outside the options', () => {
    expect(() => unpack(withVariants([variantFixture('clip-a', 3, 3)]))).toThrow('no right answer')
  })

  it('rejects a negative or fractional correct index', () => {
    expect(() => unpack(withVariants([variantFixture('clip-a', 3, -1)]))).toThrow(QuizBundleError)
    expect(() => unpack(withVariants([variantFixture('clip-a', 3, 1.5)]))).toThrow(QuizBundleError)
  })

  it('rejects an unknown clip reference in any variant', () => {
    const variants = [variantFixture('clip-a', 3, 0), variantFixture('ghost', 3, 0)]
    expect(() => unpack(withVariants(variants))).toThrow('names a missing asset')
  })

  it('rejects an unknown cover reference', () => {
    const variant = variantFixture('clip-a', 3, 0)
    variant.options[1].cover = 'ghost'
    expect(() => unpack(withVariants([variant]))).toThrow('names a missing asset')
  })

  it('rejects an unknown format version', () => {
    expect(() => unpack({ ...manifestFixture(), formatVersion: 2 })).toThrow(
      'Unknown manifest version'
    )
  })

  it('rejects a non-positive clip length', () => {
    expect(() => unpack(manifestFixture({ clipSeconds: 0 }))).toThrow('clipSeconds')
  })

  it('rejects the old single-clip question shape', () => {
    const m = manifestFixture()
    const legacy = { type: 'GUESS_TITLE', prompt: 'p', clip: 'clip-a', options: [], correct: 0 }
    expect(() => unpack({ ...m, questions: [legacy] })).toThrow('needs variants')
  })

  it('rejects an asset type that is not allowed', () => {
    const m = manifestFixture()
    m.assets[0].mime = 'text/html'
    expect(() => unpack(m)).toThrow('Unexpected asset type')
  })

  it('rejects an asset that runs past the data', () => {
    expect(() => unpack(manifestFixture(), new Uint8Array(4))).toThrow('cut off')
  })
})

describe('unpackBundle framing', () => {
  it('rejects a wrong magic', () => {
    const bytes = packBundle(manifestFixture())
    bytes[0] = 0
    expect(() => unpackBundle(bytes)).toThrow('Not a quiz bundle')
  })

  it('rejects a manifest length past the end', () => {
    const bytes = packBundle(manifestFixture())
    new DataView(bytes.buffer).setUint32(4, bytes.length, false)
    expect(() => unpackBundle(bytes)).toThrow('cut off')
  })
})

describe('scorePoints', () => {
  const scoring = { base: 500, speed: 500 }

  it('gives nothing for a wrong answer', () => {
    expect(scorePoints(scoring, 10, false, 0)).toBe(0)
  })

  it('gives the full score for an instant answer', () => {
    expect(scorePoints(scoring, 10, true, 0)).toBe(1000)
  })

  it('gives only the base at the time limit', () => {
    expect(scorePoints(scoring, 10, true, 10_000)).toBe(500)
  })

  it('scales the speed share linearly', () => {
    expect(scorePoints(scoring, 10, true, 5_000)).toBe(750)
  })
})
