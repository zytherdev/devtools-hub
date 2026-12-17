import { decodeBase64, encodeBase64 } from '@/app/lib/tools/base64'

const MAX_BYTES = 64 * 1024 * 1024

function assertWellFormedUnicode(input: string): void {
  for (let index = 0; index < input.length; index += 1) {
    const code = input.charCodeAt(index)
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = input.charCodeAt(index + 1)
      if (!(next >= 0xdc00 && next <= 0xdfff)) throw new Error('Text contains an unpaired UTF-16 surrogate and cannot be encoded as UTF-8.')
      index += 1
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      throw new Error('Text contains an unpaired UTF-16 surrogate and cannot be encoded as UTF-8.')
    }
  }
}

function assertUtf8SizeWithinLimit(input: string): void {
  let byteLength = 0
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i)
    if (code <= 0x7f) byteLength++
    else if (code <= 0x7ff) byteLength += 2
    else if (code >= 0xd800 && code <= 0xdbff && i + 1 < input.length) {
      const next = input.charCodeAt(i + 1)
      if (next >= 0xdc00 && next <= 0xdfff) {
        byteLength += 4
        i++
      } else byteLength += 3
    } else byteLength += 3
    if (byteLength > MAX_BYTES) throw new RangeError('Text exceeds the 64 MiB Base64 processing limit.')
  }
}

/** Encode arbitrary binary bytes as Base64 using the same strict size limit as text. */
export function encodeBase64Bytes(input: Uint8Array, options: Record<string, string> = {}): string {
  if (!(input instanceof Uint8Array)) throw new TypeError('Binary input must be a Uint8Array.')
  return encodeBase64(input, {
    urlSafe: options.urlSafe === 'true',
    padding: options.padding !== 'false',
  })
}

/** Decode Base64 into arbitrary bytes without coercing binary data to Unicode text. */
export function decodeBase64Bytes(input: string, options: Record<string, string> = {}): Uint8Array {
  return decodeBase64(input, {
    urlSafe: options.urlSafe === 'true',
    allowWhitespace: options.allowWhitespace === 'true',
    allowUnpadded: options.allowUnpadded === 'true',
  })
}

/** Encode or decode Unicode text as UTF-8 Base64, using fatal UTF-8 decoding. */
export function transformBase64(input: string, options: Record<string, string>): string {
  const operation = options.operation ?? options.mode ?? options.action ?? 'encode'
  if (operation === 'encode') {
    assertWellFormedUnicode(input)
    assertUtf8SizeWithinLimit(input)
    return encodeBase64Bytes(new TextEncoder().encode(input), options)
  }
  if (operation === 'decode') {
    const bytes = decodeBase64Bytes(input, options)
    // Preserve a leading U+FEFF as text instead of silently treating it as a transport BOM.
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
  }
  throw new Error('Base64 operation must be "encode" or "decode".')
}

export function run(input: string, options: Record<string, string> = {}): string {
  return transformBase64(input, options)
}
