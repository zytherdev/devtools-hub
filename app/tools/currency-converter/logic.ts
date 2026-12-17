import type { ToolOptions } from '@/app/tools/types'

export const MAX_INPUT_LENGTH = 100
const MAX_RATE_LENGTH = 100
const MAX_DECIMAL_SCALE = 100
const ALLOWED_OPTIONS = new Set(['from', 'to', 'rate', 'precision'])
const DECIMAL_PATTERN = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/
export const REFERENCE_RATE_ENDPOINT = 'https://api.frankfurter.dev/v2/rate'
export const SUPPORTED_CURRENCIES_ENDPOINT = 'https://api.frankfurter.dev/v2/currencies'

export type SupportedCurrency = { code: string; name: string }

export type ReferenceRate = {
  date: string
  base: string
  quote: string
  rate: number
}

type DecimalParts = { coefficient: bigint; scale: number }

function parseFiniteDecimal(value: string, label: string): number {
  const normalized = value.trim()
  if (!normalized || normalized.length > MAX_INPUT_LENGTH || !DECIMAL_PATTERN.test(normalized)) {
    throw new Error(`${label} must be a finite decimal number.`)
  }
  const parsed = Number(normalized)
  if (!Number.isFinite(parsed)) throw new Error(`${label} must be a finite decimal number.`)
  return parsed
}

/** Keep the JSON-number API inside JavaScript's safe magnitude and precision range. */
export function parseSafeNumber(value: string, label: string): number {
  const normalized = value.trim()
  if (!normalized || normalized.length > MAX_RATE_LENGTH) throw new Error(`${label} must be a finite decimal number.`)
  parseDecimalParts(normalized, label)
  const parsed = Number(normalized)
  if (!Number.isFinite(parsed)) throw new Error(`${label} must be a finite decimal number.`)
  const mantissa = normalized.replace(/^[+-]/, '').split(/[eE]/, 1)[0]
  const significantDigits = mantissa.replace('.', '').replace(/^0+/, '').replace(/0+$/, '').length
  if (Math.abs(parsed) > Number.MAX_SAFE_INTEGER || significantDigits > 15) {
    throw new Error(`${label} exceeds the safe JSON number range. Use at most 15 significant digits and an absolute value no greater than ${Number.MAX_SAFE_INTEGER.toLocaleString()}.`)
  }
  return parsed
}

function parseDecimalParts(value: string, label: string): DecimalParts {
  const normalized = value.trim()
  const match = /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d+))?$/.exec(normalized)
  if (!match || normalized.length > MAX_RATE_LENGTH) throw new Error(`${label} must be a finite decimal number.`)
  const whole = match[2] ?? '0'
  const fraction = match[3] ?? match[4] ?? ''
  const exponent = Number(match[5] ?? '0')
  if (!Number.isInteger(exponent) || Math.abs(exponent) > MAX_DECIMAL_SCALE) {
    throw new Error(`${label} is outside the supported decimal range.`)
  }
  const digits = `${whole}${fraction}`
  let coefficient = BigInt(`${match[1] === '-' ? '-' : ''}${digits || '0'}`)
  let scale = fraction.length - exponent
  if (scale < 0) {
    coefficient *= BigInt(10) ** BigInt(-scale)
    scale = 0
  }
  if (scale > MAX_DECIMAL_SCALE) throw new Error(`${label} is outside the supported decimal range.`)
  return { coefficient, scale }
}

function formatScaledInteger(value: bigint, scale: number): string {
  const negative = value < BigInt(0)
  const digits = (negative ? -value : value).toString().padStart(scale + 1, '0')
  if (scale === 0) return `${negative ? '-' : ''}${digits}`
  const split = digits.length - scale
  return `${negative ? '-' : ''}${digits.slice(0, split)}.${digits.slice(split)}`
}

/** Multiply decimal strings and round half away from zero without binary-float rounding. */
export function convertCurrency(amountText: string, rateText: string, precision: number): string {
  if (!Number.isInteger(precision) || precision < 0 || precision > 6) {
    throw new Error('Precision must be an integer from 0 to 6.')
  }
  const amount = parseDecimalParts(amountText, 'Amount')
  const rate = parseDecimalParts(rateText, 'Rate')
  if (rate.coefficient <= BigInt(0)) throw new Error('Rate must be a positive finite number.')

  const product = amount.coefficient * rate.coefficient
  const productScale = amount.scale + rate.scale
  let rounded: bigint
  if (productScale <= precision) {
    rounded = product * (BigInt(10) ** BigInt(precision - productScale))
  } else {
    const divisor = BigInt(10) ** BigInt(productScale - precision)
    rounded = product / divisor
    const remainder = product % divisor
    if ((remainder < BigInt(0) ? -remainder : remainder) * BigInt(2) >= divisor) {
      rounded += product < BigInt(0) ? BigInt(-1) : BigInt(1)
    }
  }
  return formatScaledInteger(rounded, precision)
}

function parseCurrency(value: string | undefined, label: string, fallback: string): string {
  const currency = value ?? fallback
  if (!/^[A-Za-z]{3}$/.test(currency)) {
    throw new Error(`Option "${label}" must contain exactly three ASCII letters.`)
  }
  return currency.toUpperCase()
}

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

function parsePrecision(value: string | undefined): number {
  const text = value ?? '2'
  if (!/^\d+$/.test(text)) throw new Error('Option "precision" must be an integer from 0 to 6.')
  const precision = Number(text)
  if (!Number.isInteger(precision) || precision < 0 || precision > 6) {
    throw new Error('Option "precision" must be an integer from 0 to 6.')
  }
  return precision
}

function validateOptions(options: ToolOptions): void {
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    throw new Error('Options must be an object containing supported settings.')
  }
  for (const key of Object.keys(options)) {
    if (!ALLOWED_OPTIONS.has(key)) throw new Error(`Unknown option: "${key}".`)
    if (typeof options[key] !== 'string') throw new Error(`Option "${key}" must be a string.`)
    if (options[key].length > MAX_RATE_LENGTH) throw new Error(`Option "${key}" exceeds the ${MAX_RATE_LENGTH}-character limit.`)
  }
}

/** Local-only calculation using the user-declared rate; rate lookup is a separate explicit operation. */
export function run(input: string, options: ToolOptions = {}): string {
  if (typeof input !== 'string' || input.length > MAX_INPUT_LENGTH) {
    throw new Error(`Amount must be a finite decimal with no more than ${MAX_INPUT_LENGTH} characters.`)
  }
  parseFiniteDecimal(input, 'Amount')
  const amount = parseSafeNumber(input, 'Amount')
  validateOptions(options)
  const from = parseCurrency(options.from, 'from', 'USD')
  const to = parseCurrency(options.to, 'to', 'EUR')
  const rateText = options.rate ?? '1'
  if (rateText.length > MAX_RATE_LENGTH) throw new Error(`Option "rate" exceeds the ${MAX_RATE_LENGTH}-character limit.`)
  parseFiniteDecimal(rateText, 'Option "rate"')
  const rate = parseSafeNumber(rateText, 'Option "rate"')
  if (rate <= 0) throw new Error('Option "rate" must be a positive finite number.')
  const precision = parsePrecision(options.precision)
  const resultText = convertCurrency(input, rateText, precision)
  const result = parseSafeNumber(resultText, 'Converted amount')
  return JSON.stringify({ from, to, rate, amount, result })
}

/** Fetch one reference rate from a fixed public API; only currency codes are sent. */
export async function fetchReferenceRate(fromInput: string, toInput: string, signal?: AbortSignal): Promise<ReferenceRate> {
  const from = parseCurrency(fromInput, 'from', 'USD')
  const to = parseCurrency(toInput, 'to', 'EUR')
  if (from === to) return { date: '', base: from, quote: to, rate: 1 }

  const url = `${REFERENCE_RATE_ENDPOINT}/${encodeURIComponent(from.toLowerCase())}/${encodeURIComponent(to.toLowerCase())}`
  let response: Response
  try {
    response = await fetch(url, {
      method: 'GET',
      mode: 'cors',
      credentials: 'omit',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      signal,
      headers: { Accept: 'application/json' },
    })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw error
    throw new Error('Could not reach Frankfurter. Check your connection and try again.')
  }

  let body: unknown
  try {
    body = await response.json()
  } catch {
    throw new Error('Frankfurter returned an unreadable response. Try again later.')
  }
  if (!response.ok) {
    const detail = body && typeof body === 'object' && 'message' in body && typeof body.message === 'string'
      ? body.message
      : `HTTP ${response.status}`
    throw new Error(`Frankfurter could not find this currency pair: ${detail}`)
  }
  if (!body || typeof body !== 'object') throw new Error('Frankfurter returned an invalid rate response.')
  const value = body as Record<string, unknown>
  if (
    value.base !== from || value.quote !== to ||
    typeof value.rate !== 'number' || !Number.isFinite(value.rate) || value.rate <= 0 ||
    typeof value.date !== 'string' || !isCalendarDate(value.date)
  ) {
    throw new Error('Frankfurter returned a rate response with unexpected fields.')
  }
  return { date: value.date, base: from, quote: to, rate: value.rate }
}

/** Fetch fiat currency names only when requested; amounts and rates are never sent. */
export async function fetchSupportedCurrencies(signal?: AbortSignal): Promise<SupportedCurrency[]> {
  let response: Response
  try {
    response = await fetch(SUPPORTED_CURRENCIES_ENDPOINT, {
      method: 'GET',
      mode: 'cors',
      credentials: 'omit',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      signal,
      headers: { Accept: 'application/json' },
    })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw error
    throw new Error('Could not load supported currencies from Frankfurter. Check your connection and try again.')
  }

  let body: unknown
  try {
    body = await response.json()
  } catch {
    throw new Error('Frankfurter returned an unreadable currency list. Try again later.')
  }
  if (!response.ok) throw new Error(`Frankfurter could not load supported currencies: HTTP ${response.status}`)
  if (!Array.isArray(body)) throw new Error('Frankfurter returned an invalid currency list.')

  const currencies: SupportedCurrency[] = []
  for (const item of body) {
    if (!item || typeof item !== 'object') throw new Error('Frankfurter returned an invalid currency list.')
    const value = item as Record<string, unknown>
    if (typeof value.iso_code !== 'string' || !/^[A-Z]{3}$/.test(value.iso_code) ||
        typeof value.name !== 'string' || value.name.trim().length === 0 || typeof value.type !== 'string') {
      throw new Error('Frankfurter returned an invalid currency list.')
    }
    if (value.type === 'currency') currencies.push({ code: value.iso_code, name: value.name })
  }
  return currencies.sort((left, right) => left.name.localeCompare(right.name))
}
