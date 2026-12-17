import type { ToolOptions } from '@/app/tools/types'

const MAX_INPUT_CHARACTERS = 1_000_000
const MAX_LINES = 100_000
const ORDERS = new Set(['alphabetical-asc', 'alphabetical-desc', 'natural-asc', 'natural-desc', 'numeric-asc', 'numeric-desc', 'length-asc', 'length-desc', 'reverse'])
const ALPHABETICAL_COLLATOR = new Intl.Collator(undefined, { numeric: false, sensitivity: 'base' })
const NATURAL_COLLATOR = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

type DecimalParts = { negative: boolean; integer: string; fraction: string }

function decimalParts(value: string): DecimalParts | null {
  const trimmed = value.trim()
  if (!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(trimmed)) return null
  const negative = trimmed.startsWith('-')
  const unsigned = trimmed.replace(/^[-+]/, '')
  const [integerPart = '', fractionPart = ''] = unsigned.split('.')
  const integer = integerPart.replace(/^0+/, '') || '0'
  const fraction = fractionPart.replace(/0+$/, '')
  return { negative: negative && (integer !== '0' || fraction !== ''), integer, fraction }
}

function compareDecimals(left: DecimalParts, right: DecimalParts): number {
  if (left.negative !== right.negative) return left.negative ? -1 : 1
  let comparison = left.integer.length - right.integer.length
  if (comparison === 0) comparison = left.integer < right.integer ? -1 : left.integer > right.integer ? 1 : 0
  if (comparison === 0) {
    const length = Math.max(left.fraction.length, right.fraction.length)
    for (let index = 0; index < length && comparison === 0; index += 1) {
      const leftDigit = left.fraction[index] ?? '0'
      const rightDigit = right.fraction[index] ?? '0'
      comparison = leftDigit < rightDigit ? -1 : leftDigit > rightDigit ? 1 : 0
    }
  }
  return left.negative ? -comparison : comparison
}

function flag(value: string | undefined, name: string, fallback: boolean): boolean {
  const candidate = value ?? String(fallback)
  if (candidate !== 'true' && candidate !== 'false') throw new Error(`${name} must be true or false.`)
  return candidate === 'true'
}

export function run(input: string, options: ToolOptions = {}): string {
  if (typeof input !== 'string') throw new Error('Input must be text.')
  if (input.length > MAX_INPUT_CHARACTERS) throw new Error('Input exceeds the 1,000,000-character limit.')
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new Error('Options must be an object.')
  const allowed = new Set(['order', 'unique', 'trimWhitespace', 'ignoreEmpty'])
  const unknown = Object.keys(options).find(key => !allowed.has(key))
  if (unknown) throw new Error(`Unknown option: ${unknown}.`)
  for (const [key, value] of Object.entries(options)) if (typeof value !== 'string') throw new Error(`${key} must be a string.`)

  const order = options.order ?? 'alphabetical-asc'
  if (!ORDERS.has(order)) throw new Error('order must be alphabetical, natural, numeric, length (ascending or descending), or reverse.')
  const unique = flag(options.unique, 'unique', false)
  const trimWhitespace = flag(options.trimWhitespace, 'trimWhitespace', false)
  const ignoreEmpty = flag(options.ignoreEmpty, 'ignoreEmpty', false)
  if (input === '') return ''

  const normalized = input.replace(/\r\n?/g, '\n')
  const lines = normalized.split('\n')
  if (normalized.endsWith('\n')) lines.pop()
  if (lines.length > MAX_LINES) throw new Error(`Input may contain at most ${MAX_LINES.toLocaleString('en-US')} lines.`)
  let result = lines.map(line => trimWhitespace ? line.trim() : line)
  if (ignoreEmpty) result = result.filter(line => line.length > 0)
  if (unique) {
    const seen = new Set<string>()
    result = result.filter(line => {
      if (seen.has(line)) return false
      seen.add(line)
      return true
    })
  }
  if (order === 'reverse') result.reverse()
  else {
    const direction = order.endsWith('desc') ? -1 : 1
    const numeric = order.startsWith('numeric')
    const natural = order.startsWith('natural')
    const byLength = order.startsWith('length')
    result = result.map((line, index) => ({
      line,
      index,
      decimal: numeric ? decimalParts(line) : null,
      length: byLength ? Array.from(line).length : 0,
    })).sort((left, right) => {
      let comparison = 0
      if (byLength) {
        comparison = left.length - right.length
      } else if (numeric) {
        if (left.decimal && !right.decimal) return -1
        if (!left.decimal && right.decimal) return 1
        comparison = left.decimal && right.decimal
          ? compareDecimals(left.decimal, right.decimal)
          : NATURAL_COLLATOR.compare(left.line, right.line)
      } else {
        comparison = (natural ? NATURAL_COLLATOR : ALPHABETICAL_COLLATOR).compare(left.line, right.line)
      }
      return comparison === 0 ? left.index - right.index : comparison * direction
    }).map(item => item.line)
  }
  return result.join('\n')
}
