import type { ToolOptions } from '@/app/tools/types'

export const HMAC_ALGORITHMS = ['SHA-256', 'SHA-384', 'SHA-512'] as const
export type HmacAlgorithm = (typeof HMAC_ALGORITHMS)[number]

export const HMAC_ENCODINGS = ['hex', 'base64', 'base64url'] as const
export type HmacEncoding = (typeof HMAC_ENCODINGS)[number]

const DEFAULT_ALGORITHM: HmacAlgorithm = 'SHA-256'
const DEFAULT_ENCODING: HmacEncoding = 'hex'
export const MAX_INPUT_BYTES = 1024 * 1024
export const MAX_SECRET_KEY_BYTES = 64 * 1024
export const MAX_SIGNATURE_CHARS = 128
const ALLOWED_OPTIONS = new Set(['secretKey', 'algorithm', 'encoding'])

export function utf8ByteLength(value: string): number {
  let bytes = 0
  for (const character of value) {
    const codePoint = character.codePointAt(0) ?? 0
    if (codePoint <= 0x7f) bytes += 1
    else if (codePoint <= 0x7ff) bytes += 2
    else if (codePoint >= 0xd800 && codePoint <= 0xdfff) bytes += 3
    else if (codePoint <= 0xffff) bytes += 3
    else bytes += 4
  }
  return bytes
}

/** Keep the longest whole-code-point prefix that fits the UTF-8 byte budget. */
export function truncateUtf8(value: string, maxBytes: number): string {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 0) throw new RangeError('UTF-8 byte limit must be a non-negative safe integer.')
  let bytes = 0
  let end = 0
  for (const character of value) {
    const characterBytes = utf8ByteLength(character)
    if (bytes + characterBytes > maxBytes) break
    bytes += characterBytes
    end += character.length
  }
  return end === value.length ? value : value.slice(0, end)
}

interface HmacOptions {
  secretKey: string
  algorithm: HmacAlgorithm
  encoding: HmacEncoding
}

function validateOptions(options: unknown): HmacOptions {
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError('HMAC options must be an object.')
  }
  const prototype = Object.getPrototypeOf(options)
  if (prototype !== Object.prototype && prototype !== null) {
    throw new TypeError('HMAC options must be a plain object.')
  }

  for (const key of Object.keys(options)) {
    if (!ALLOWED_OPTIONS.has(key)) throw new Error(`Unknown HMAC option: "${key}".`)
  }

  const record = options as Record<string, unknown>
  const secretKey = Object.hasOwn(record, 'secretKey') ? record.secretKey : ''
  if (typeof secretKey !== 'string' || secretKey.length === 0) {
    throw new Error('A non-empty secretKey string is required.')
  }
  if (secretKey.length > MAX_SECRET_KEY_BYTES) {
    throw new RangeError('Secret key exceeds the 64 KiB HMAC key limit.')
  }

  const algorithm = Object.hasOwn(record, 'algorithm') ? record.algorithm : DEFAULT_ALGORITHM
  if (typeof algorithm !== 'string' || !(HMAC_ALGORITHMS as readonly string[]).includes(algorithm)) {
    throw new Error(`Algorithm must be one of: ${HMAC_ALGORITHMS.join(', ')}.`)
  }

  const encoding = Object.hasOwn(record, 'encoding') ? record.encoding : DEFAULT_ENCODING
  if (typeof encoding !== 'string' || !(HMAC_ENCODINGS as readonly string[]).includes(encoding)) {
    throw new Error(`Encoding must be one of: ${HMAC_ENCODINGS.join(', ')}.`)
  }

  return { secretKey, algorithm: algorithm as HmacAlgorithm, encoding: encoding as HmacEncoding }
}

function encodeUtf8(value: string, label: 'HMAC input' | 'Secret key', maxBytes: number): Uint8Array {
  const limitName = label === 'HMAC input' ? '1 MiB input' : '64 KiB key'
  if (value.length > maxBytes) throw new RangeError(`${label} exceeds the ${limitName} limit.`)
  if (utf8ByteLength(value) > maxBytes) throw new RangeError(`${label} exceeds the ${limitName} limit when encoded as UTF-8.`)
  const bytes = new TextEncoder().encode(value)
  if (bytes.byteLength > maxBytes) {
    throw new RangeError(`${label} exceeds the ${limitName} limit when encoded as UTF-8.`)
  }
  return bytes
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new ArrayBuffer(bytes.byteLength)
  new Uint8Array(copy).set(bytes)
  return copy
}

function encodeDigest(digest: ArrayBuffer, encoding: HmacEncoding): string {
  const bytes = new Uint8Array(digest)
  if (encoding === 'hex') {
    return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
  }

  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  const base64 = btoa(binary)
  return encoding === 'base64url'
    ? base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
    : base64
}

function decodeSignature(signature: string, encoding: HmacEncoding): Uint8Array | null {
  if (signature.length === 0 || signature.length > MAX_SIGNATURE_CHARS) return null
  if (encoding === 'hex') {
    if (!/^(?:[0-9a-fA-F]{2})+$/.test(signature)) return null
    return Uint8Array.from(signature.match(/.{2}/g) ?? [], pair => Number.parseInt(pair, 16))
  }

  const isBase64Url = encoding === 'base64url'
  const pattern = isBase64Url ? /^[A-Za-z0-9_-]+$/ : /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/
  if (!pattern.test(signature)) return null
  const base64 = isBase64Url
    ? signature.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (signature.length % 4)) % 4)
    : signature

  try {
    const binary = atob(base64)
    const bytes = Uint8Array.from(binary, character => character.charCodeAt(0))
    return encodeDigest(toArrayBuffer(bytes), encoding) === signature ? bytes : null
  } catch {
    return null
  }
}

function getSubtleCrypto(): SubtleCrypto {
  const subtle = globalThis.crypto?.subtle
  if (!subtle || typeof subtle.importKey !== 'function' || typeof subtle.sign !== 'function' || typeof subtle.verify !== 'function') {
    throw new Error('Browser Web Crypto is unavailable. Use a secure browser context to generate or verify HMACs.')
  }
  return subtle
}

async function importHmacKey(subtle: SubtleCrypto, keyBytes: Uint8Array, algorithm: HmacAlgorithm, usage: KeyUsage[]): Promise<CryptoKey> {
  try {
    return await subtle.importKey('raw', toArrayBuffer(keyBytes), { name: 'HMAC', hash: { name: algorithm } }, false, usage)
  } catch {
    throw new Error(`The ${algorithm} HMAC algorithm is unavailable in this browser.`)
  }
}

function prepare(input: string, options: unknown) {
  if (typeof input !== 'string') throw new TypeError('HMAC input must be text.')
  const validated = validateOptions(options)
  return {
    ...validated,
    inputBytes: encodeUtf8(input, 'HMAC input', MAX_INPUT_BYTES),
    keyBytes: encodeUtf8(validated.secretKey, 'Secret key', MAX_SECRET_KEY_BYTES),
  }
}

/** Generate an HMAC locally with browser Web Crypto; neither the input nor key is sent elsewhere. */
export async function run(input: string, options: ToolOptions = {}): Promise<string> {
  const { algorithm, encoding, inputBytes, keyBytes } = prepare(input, options)
  const subtle = getSubtleCrypto()
  const key = await importHmacKey(subtle, keyBytes, algorithm, ['sign'])
  try {
    const signature = await subtle.sign('HMAC', key, toArrayBuffer(inputBytes))
    return encodeDigest(signature, encoding)
  } catch {
    throw new Error(`The ${algorithm} HMAC algorithm is unavailable in this browser.`)
  }
}

/** Verify a pasted, correctly encoded HMAC locally without comparing secret-dependent strings. */
export async function verify(input: string, signature: string, options: ToolOptions = {}): Promise<boolean> {
  if (typeof signature !== 'string') throw new TypeError('HMAC signature must be text.')
  const { algorithm, encoding, inputBytes, keyBytes } = prepare(input, options)
  const signatureBytes = decodeSignature(signature, encoding)
  if (!signatureBytes) return false

  const subtle = getSubtleCrypto()
  const key = await importHmacKey(subtle, keyBytes, algorithm, ['verify'])
  try {
    return await subtle.verify('HMAC', key, toArrayBuffer(signatureBytes), toArrayBuffer(inputBytes))
  } catch {
    throw new Error(`The ${algorithm} HMAC algorithm is unavailable in this browser.`)
  }
}
