import type { ToolOptions } from '@/app/tools/types'

const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz'
const MAX_INPUT_LENGTH = 1_000
const MAX_FRACTION_DIGITS = 128

function parseBase(value: string | undefined, name: string, fallback: number): number {
  const candidate = value ?? String(fallback)
  if (typeof candidate !== 'string' || !/^\d{1,2}$/.test(candidate)) throw new Error(`${name} must be a base from 2 to 36.`)
  const base = Number(candidate)
  if (!Number.isInteger(base) || base < 2 || base > 36) throw new Error(`${name} must be a base from 2 to 36.`)
  return base
}

function parseDigits(text: string, base: number): bigint {
  let value = BigInt(0)
  for (const character of text) {
    const code = character.charCodeAt(0)
    const digit = code >= 48 && code <= 57
      ? code - 48
      : code >= 65 && code <= 90
        ? code - 55
        : code >= 97 && code <= 122
          ? code - 87
          : -1
    if (digit < 0 || digit >= base) throw new Error(`Digit ${character} is not valid in base ${base}.`)
    value = value * BigInt(base) + BigInt(digit)
  }
  return value
}

function parseRational(text: string, base: number): { numerator: bigint; denominator: bigint } {
  let unsigned = text
  let sign = BigInt(1)
  if (unsigned.startsWith('-') || unsigned.startsWith('+')) {
    if (unsigned[0] === '-') sign = BigInt(-1)
    unsigned = unsigned.slice(1)
  }

  const point = unsigned.indexOf('.')
  if (point !== -1 && unsigned.indexOf('.', point + 1) !== -1) {
    throw new Error('Input must be a valid number in the selected base, with at most one radix point.')
  }
  const wholeText = point === -1 ? unsigned : unsigned.slice(0, point)
  const fractionalText = point === -1 ? '' : unsigned.slice(point + 1)
  if (wholeText.length === 0 && fractionalText.length === 0) {
    throw new Error('Input must contain digits for the selected base.')
  }

  const whole = wholeText.length ? parseDigits(wholeText, base) : BigInt(0)
  const denominator = BigInt(base) ** BigInt(fractionalText.length)
  const fraction = fractionalText.length ? parseDigits(fractionalText, base) : BigInt(0)
  return { numerator: (whole * denominator + fraction) * sign, denominator }
}

export function run(input: string, options: ToolOptions = {}): string {
  if (typeof input !== 'string' || input.trim().length === 0 || input.trim().length > MAX_INPUT_LENGTH) {
    throw new Error(`Input must contain 1 to ${MAX_INPUT_LENGTH} base digits.`)
  }
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new Error('Options must be an object.')
  const unknown = Object.keys(options).find(key => !['fromBase', 'toBase'].includes(key))
  if (unknown) throw new Error(`Unknown option: ${unknown}.`)
  for (const [key, value] of Object.entries(options)) if (typeof value !== 'string') throw new Error(`${key} must be a string.`)

  const fromBase = parseBase(options.fromBase, 'fromBase', 10)
  const toBase = parseBase(options.toBase, 'toBase', 16)
  const { numerator, denominator } = parseRational(input.trim(), fromBase)
  const negative = numerator < BigInt(0)
  const magnitude = negative ? -numerator : numerator
  const integerPart = magnitude / denominator
  let remainder = magnitude % denominator
  let result = integerPart.toString(toBase)

  if (remainder !== BigInt(0)) {
    let fractional = ''
    let digitCount = 0
    while (remainder !== BigInt(0) && digitCount < MAX_FRACTION_DIGITS) {
      const scaled = remainder * BigInt(toBase)
      const digit = Number(scaled / denominator)
      remainder = scaled % denominator
      fractional += DIGITS[digit]
      digitCount += 1
    }
    result += `.${fractional}${remainder === BigInt(0) ? '' : '…'}`
  }

  return `${negative && magnitude !== BigInt(0) ? '-' : ''}${result}`
}
