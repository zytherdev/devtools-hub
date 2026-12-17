import type { ToolOptions } from '@/app/tools/types'

const MAX_INPUT_LENGTH = 320
const MAX_ADDRESS_LENGTH = 254
const MAX_LOCAL_PART_LENGTH = 64
const MAX_DOMAIN_LENGTH = 253
const MAX_LABEL_LENGTH = 63
const MAX_OUTPUT_LENGTH = 8192
const ATEXT = /^[A-Za-z0-9!#$%&'*+\-/=?^_`{|}~]+$/
const DOMAIN_LABEL = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/

type ValidationResult = {
  input: string
  valid: boolean
  localPart: string | null
  domain: string | null
  normalized: string | null
  reason: string | null
  message: string
}

function decodePunycodeLabel(label: string): string | null {
  const input = label.slice(4).toLowerCase()
  const delimiter = input.lastIndexOf('-')
  const output: number[] = []
  let cursor = 0
  let i = 0

  if (delimiter >= 0) {
    for (const character of input.slice(0, delimiter)) output.push(character.charCodeAt(0))
    cursor = delimiter + 1
  }

  let n = 128
  let bias = 72
  while (cursor < input.length) {
    const oldI = i
    let weight = 1
    for (let k = 36; ; k += 36) {
      if (cursor >= input.length) return null
      const code = input.charCodeAt(cursor++)
      const digit = code >= 48 && code <= 57 ? code - 22 : code >= 65 && code <= 90 ? code - 65 : code >= 97 && code <= 122 ? code - 97 : -1
      if (digit < 0) return null
      if (digit > Math.floor((Number.MAX_SAFE_INTEGER - i) / weight)) return null
      i += digit * weight
      const threshold = k <= bias ? 1 : k >= bias + 26 ? 26 : k - bias
      if (digit < threshold) break
      const factor = 36 - threshold
      if (weight > Math.floor(Number.MAX_SAFE_INTEGER / factor)) return null
      weight *= factor
    }

    const points = output.length + 1
    let delta = i - oldI
    delta = oldI === 0 ? Math.floor(delta / 700) : Math.floor(delta / 2)
    delta += Math.floor(delta / points)
    let k = 0
    while (delta > 455) {
      delta = Math.floor(delta / 35)
      k += 36
    }
    bias = k + Math.floor((36 * delta) / (delta + 38))

    n += Math.floor(i / points)
    i %= points
    if (n > 0x10ffff || (n >= 0xd800 && n <= 0xdfff)) return null
    output.splice(i, 0, n)
    i += 1
  }

  if (!output.some(point => point > 0x7f)) return null
  return String.fromCodePoint(...output)
}

function isValidDomainLabel(label: string): boolean {
  if (!DOMAIN_LABEL.test(label)) return false
  if (!label.toLowerCase().startsWith('xn--')) return true
  try {
    const unicodeLabel = decodePunycodeLabel(label)
    if (!unicodeLabel) return false
    const normalized = new URL(`http://${unicodeLabel}.invalid/`).hostname.toLowerCase()
    return normalized.split('.')[0] === label.toLowerCase()
  } catch {
    return false
  }
}

function findAddressSeparator(input: string): number {
  let inQuotedString = false
  let escaped = false
  let separator = -1

  for (let index = 0; index < input.length; index += 1) {
    const character = input[index]
    if (inQuotedString) {
      if (escaped) escaped = false
      else if (character === '\\') escaped = true
      else if (character === '"') inQuotedString = false
    } else if (character === '"') {
      inQuotedString = true
    } else if (character === '@') {
      if (separator !== -1) return -2
      separator = index
    }
  }

  return inQuotedString ? -1 : separator
}

function isValidLocalPart(localPart: string): boolean {
  if (!localPart.startsWith('"')) {
    return localPart.split('.').every(atom => atom.length > 0 && ATEXT.test(atom))
  }
  if (localPart.length < 2 || !localPart.endsWith('"')) return false

  for (let index = 1; index < localPart.length - 1; index += 1) {
    const code = localPart.charCodeAt(index)
    if (localPart[index] === '\\') {
      index += 1
      if (index >= localPart.length - 1) return false
      const escapedCode = localPart.charCodeAt(index)
      if (escapedCode < 32 || escapedCode > 126) return false
    } else if (!(code === 32 || code === 33 || (code >= 35 && code <= 91) || (code >= 93 && code <= 126))) {
      return false
    }
  }
  return true
}

function isValidIpv4Address(address: string): boolean {
  const groups = address.split('.')
  return groups.length === 4 && groups.every(group => /^\d{1,3}$/.test(group) && Number(group) <= 255)
}

function isValidDomainLiteral(domain: string): boolean {
  if (!domain.startsWith('[') || !domain.endsWith(']')) return false
  const address = domain.slice(1, -1)
  if (isValidIpv4Address(address)) return true

  if (/^ipv6:/i.test(address)) {
    const ipv6Address = address.slice(5)
    if (!ipv6Address) return false
    try {
      new URL(`http://[${ipv6Address}]/`)
      return true
    } catch {
      return false
    }
  }

  const colon = address.indexOf(':')
  if (colon < 1) return false
  const tag = address.slice(0, colon)
  const content = address.slice(colon + 1)
  return tag.toLowerCase() !== 'ipv6'
    && /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(tag)
    && content.length > 0
    && [...content].every(character => {
      const code = character.charCodeAt(0)
      return code >= 33 && code <= 126 && code !== 91 && code !== 92 && code !== 93
    })
}

function validateOptions(options: ToolOptions): void {
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    throw new Error('Options must be a JSON object.')
  }
  const unknown = Object.keys(options)
  if (unknown.length > 0) {
    throw new Error(`Unknown option "${unknown[0]}". This tool does not accept options.`)
  }
}

function getInvalidReason(input: string): { reason: string; localPart: string | null; domain: string | null } | null {
  if (input.length > MAX_ADDRESS_LENGTH) {
    return { reason: `An email address must be ${MAX_ADDRESS_LENGTH} characters or fewer.`, localPart: null, domain: null }
  }
  if (/[\x00-\x08\x0b-\x1f\x7f]/.test(input)) {
    return { reason: 'Control characters are not allowed.', localPart: null, domain: null }
  }
  if (/[\x80-\uffff]/.test(input)) {
    return { reason: 'Use ASCII characters only; convert internationalized domain names to punycode.', localPart: null, domain: null }
  }

  const at = findAddressSeparator(input)
  if (at < 0) {
    return { reason: 'Enter exactly one email address with one @ separator.', localPart: null, domain: null }
  }
  const localPart = input.slice(0, at)
  const domain = input.slice(at + 1)

  if (!localPart) return { reason: 'The local part before @ must not be empty.', localPart, domain }
  if (!domain) return { reason: 'The domain after @ must not be empty.', localPart, domain }
  if (/\s/.test(input) && !isValidLocalPart(localPart)) {
    return { reason: 'Whitespace is allowed only inside a quoted local part.', localPart, domain }
  }
  if (localPart.length > MAX_LOCAL_PART_LENGTH) {
    return { reason: `The local part must be ${MAX_LOCAL_PART_LENGTH} characters or fewer.`, localPart, domain }
  }

  if (!isValidLocalPart(localPart)) {
    return {
      reason: 'The local part must use dot-atom or a properly quoted string.',
      localPart,
      domain,
    }
  }

  if (domain.length > MAX_DOMAIN_LENGTH) {
    return { reason: `The domain must be ${MAX_DOMAIN_LENGTH} characters or fewer.`, localPart, domain }
  }
  if (domain.includes('[') || domain.includes(']')) {
    return isValidDomainLiteral(domain)
      ? null
      : { reason: 'A domain literal must contain a valid IPv4, IPv6, or tagged address in brackets.', localPart, domain }
  }
  const labels = domain.split('.')
  if (labels.some(label => label.length === 0)) {
    return { reason: 'Domain labels must not be empty.', localPart, domain }
  }
  if (labels.some(label => label.length > MAX_LABEL_LENGTH)) {
    return { reason: `Each domain label must be ${MAX_LABEL_LENGTH} characters or fewer.`, localPart, domain }
  }
  if (labels.some(label => !isValidDomainLabel(label))) {
    return { reason: 'Domain labels must be valid ASCII or IDNA punycode labels.', localPart, domain }
  }
  return null
}

export function run(input: string, options: ToolOptions = {}): string {
  if (typeof input !== 'string') throw new Error('Input must be text.')
  if (input.length > MAX_INPUT_LENGTH) throw new Error(`Input must be ${MAX_INPUT_LENGTH} characters or fewer.`)
  if (!input) throw new Error('Enter one email address.')
  validateOptions(options)

  const invalid = getInvalidReason(input)
  const valid = invalid === null
  const separator = valid ? findAddressSeparator(input) : -1
  const localPart = valid ? input.slice(0, separator) : invalid.localPart
  const domain = valid ? input.slice(separator + 1) : invalid.domain
  const result: ValidationResult = {
    input,
    valid,
    localPart,
    domain,
    normalized: valid ? `${localPart}@${domain?.toLowerCase()}` : null,
    reason: invalid?.reason ?? null,
    message: valid
      ? 'Syntax is valid. DNS, mailbox existence, and deliverability were not checked.'
      : invalid.reason,
  }
  const output = JSON.stringify(result, null, 2)
  if (output.length > MAX_OUTPUT_LENGTH) throw new Error('The result exceeded the output limit.')
  return output
}
