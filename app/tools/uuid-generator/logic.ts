import type { ToolOptions } from '@/app/tools/types'

const MAX_UUIDS = 1_000
const MAX_TIMESTAMP = 0xffffffffffff
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[47][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

type UuidVersion = '4' | '7'

function parseCount(value: string | undefined): number {
  if (value === undefined) return 1
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    throw new Error('Option "count" must be a whole number from 1 to 1000.')
  }

  const count = Number(value)
  if (!Number.isSafeInteger(count) || count < 1 || count > MAX_UUIDS) {
    throw new Error('Option "count" must be a whole number from 1 to 1000.')
  }
  return count
}

function parseBooleanOption(value: string | undefined, name: string, defaultValue: boolean): boolean {
  if (value === undefined) return defaultValue
  if (value === 'true') return true
  if (value === 'false') return false
  throw new Error(`Option "${name}" must be "true" or "false".`)
}

function getRandomBytes(): Uint8Array {
  const webCrypto = globalThis.crypto
  if (!webCrypto || typeof webCrypto.getRandomValues !== 'function') {
    throw new Error('Secure UUID generation is unavailable because Web Crypto is not supported in this environment.')
  }

  const bytes = new Uint8Array(16)
  try {
    webCrypto.getRandomValues(bytes)
  } catch {
    throw new Error('Secure UUID generation failed because Web Crypto could not provide random bytes.')
  }
  return bytes
}

function formatUuid(bytes: Uint8Array, uppercase: boolean, hyphens: boolean): string {
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
  const compact = hyphens
    ? `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
    : hex
  return uppercase ? compact.toUpperCase() : compact
}

function getUuid(version: UuidVersion, uppercase: boolean, hyphens: boolean): string {
  const bytes = getRandomBytes()

  if (version === '4') {
    // RFC 9562 UUIDv4: random data with the version and variant bits reserved.
    bytes[6] = (bytes[6] & 0x0f) | 0x40
  } else {
    // RFC 9562 UUIDv7: 48-bit big-endian Unix timestamp in milliseconds.
    const timestamp = Date.now()
    if (!Number.isSafeInteger(timestamp) || timestamp < 0 || timestamp > MAX_TIMESTAMP) {
      throw new Error('System time is outside the timestamp range supported by UUID v7.')
    }
    let remainingTimestamp = timestamp
    for (let index = 5; index >= 0; index -= 1) {
      bytes[index] = remainingTimestamp % 256
      remainingTimestamp = Math.floor(remainingTimestamp / 256)
    }
    bytes[6] = (bytes[6] & 0x0f) | 0x70
  }

  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const uuid = formatUuid(bytes, uppercase, hyphens)
  const normalized = uuid.replaceAll('-', '').toLowerCase()
  const canonical = `${normalized.slice(0, 8)}-${normalized.slice(8, 12)}-${normalized.slice(12, 16)}-${normalized.slice(16, 20)}-${normalized.slice(20)}`
  if (!UUID_PATTERN.test(canonical) || Number.parseInt(normalized[12], 16) !== Number(version)) {
    throw new Error('Secure UUID generation produced an invalid UUID.')
  }
  return uuid
}

export function run(input: string, options: ToolOptions = {}): string {
  if (typeof input !== 'string' || input.trim().length > 0) {
    throw new Error('UUID Generator does not accept input text; configure generation in the options instead.')
  }
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    throw new Error('Options must be an object containing supported UUID settings.')
  }

  for (const key of Object.keys(options)) {
    if (key === 'namespace' || key === 'name') {
      throw new Error(`Option "${key}" is only used by UUID v5, which this tool does not support.`)
    }
    if (key !== 'version' && key !== 'count' && key !== 'uppercase' && key !== 'hyphens') {
      throw new Error(`Unknown option "${key}". Supported options are "version", "count", "uppercase", and "hyphens".`)
    }
  }

  const version = options.version === undefined ? '4' : options.version
  if (version !== '4' && version !== '7') {
    throw new Error('Option "version" must be "4" or "7"; this tool supports UUID v4 and v7.')
  }
  const count = parseCount(options.count)
  const uppercase = parseBooleanOption(options.uppercase, 'uppercase', false)
  const hyphens = parseBooleanOption(options.hyphens, 'hyphens', true)
  const uuids: string[] = []
  for (let index = 0; index < count; index += 1) {
    uuids.push(getUuid(version, uppercase, hyphens))
  }
  return uuids.join('\n')
}
