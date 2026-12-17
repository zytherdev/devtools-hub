import type { ToolOptions } from '@/app/tools/types'

const ISO_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?(Z|([+-])(\d{2}):(\d{2}))$/
const MAX_DATE_MILLISECONDS = 8_640_000_000_000_000
const MAX_TIMESTAMP_BY_UNIT: Record<string, string> = {
  seconds: '8640000000000',
  milliseconds: '8640000000000000',
  microseconds: '8640000000000000000',
  nanoseconds: '8640000000000000000000',
}

type Timestamp = { milliseconds: number; nanosecondRemainder: number }

function normalizeTimestamp(milliseconds: number, nanosecondRemainder: number): Timestamp {
  if (!Number.isFinite(milliseconds) || !Number.isSafeInteger(milliseconds) || milliseconds < -MAX_DATE_MILLISECONDS || milliseconds > MAX_DATE_MILLISECONDS || (milliseconds === MAX_DATE_MILLISECONDS && nanosecondRemainder > 0)) {
    throw new Error('Timestamp is outside the supported JavaScript Date range.')
  }
  return { milliseconds, nanosecondRemainder }
}

function parseIsoWithZone(input: string): Timestamp {
  const match = ISO_PATTERN.exec(input)
  if (!match) throw new Error('Use ISO-8601 format with an explicit timezone, such as 2026-01-01T12:30:00.123456789Z.')
  const [, yearText, monthText, dayText, hourText, minuteText, secondText, fraction = '', zone, sign, offsetHourText, offsetMinuteText] = match
  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)
  const hour = Number(hourText)
  const minute = Number(minuteText)
  const second = Number(secondText)
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  const daysInMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth[month - 1] || hour > 23 || minute > 59 || second > 59) throw new Error('ISO date/time components are outside their valid ranges.')

  let offsetMinutes = 0
  if (zone !== 'Z') {
    const offsetHours = Number(offsetHourText)
    const extraMinutes = Number(offsetMinuteText)
    if (offsetHours > 14 || extraMinutes > 59 || (offsetHours === 14 && extraMinutes !== 0)) throw new Error('Timezone offset must be within ±14:00.')
    offsetMinutes = (sign === '+' ? 1 : -1) * (offsetHours * 60 + extraMinutes)
  }

  const date = new Date(0)
  date.setUTCFullYear(year, month - 1, day)
  date.setUTCHours(hour, minute, second, 0)
  const wholeSecondMilliseconds = date.getTime() - offsetMinutes * 60_000
  const fractionalNanoseconds = Number(fraction.padEnd(9, '0') || '0')
  const fractionalMilliseconds = Math.floor(fractionalNanoseconds / 1_000_000)
  const remainder = fractionalNanoseconds % 1_000_000
  return normalizeTimestamp(wholeSecondMilliseconds + fractionalMilliseconds, remainder)
}

function stripLeadingZeros(value: string): string {
  return value.replace(/^0+(?=\d)/, '')
}

function decimalExceeds(value: string, limit: string): boolean {
  const normalized = stripLeadingZeros(value)
  return normalized.length > limit.length || (normalized.length === limit.length && normalized > limit)
}

function divideDecimal(value: string, divisor: number): { quotient: string; remainder: number } {
  let remainder = 0
  let quotient = ''
  for (const character of value) {
    const partial = remainder * 10 + Number(character)
    const digit = Math.floor(partial / divisor)
    remainder = partial % divisor
    if (quotient || digit) quotient += String(digit)
  }
  return { quotient: quotient || '0', remainder }
}

function addSmallToDecimal(value: string, addition: number): string {
  const digits = value.split('')
  let carry = addition
  for (let index = digits.length - 1; index >= 0 && carry > 0; index--) {
    const sum = Number(digits[index]) + (carry % 10)
    carry = Math.floor(carry / 10) + Math.floor(sum / 10)
    digits[index] = String(sum % 10)
  }
  while (carry > 0) {
    digits.unshift(String(carry % 10))
    carry = Math.floor(carry / 10)
  }
  return digits.join('')
}

function nanosecondsAsDecimal(timestamp: Timestamp): string {
  const { milliseconds, nanosecondRemainder } = timestamp
  if (milliseconds >= 0) {
    return stripLeadingZeros(addSmallToDecimal(`${String(milliseconds)}000000`, nanosecondRemainder))
  }
  const magnitude = Math.abs(milliseconds)
  if (nanosecondRemainder === 0) return `-${String(magnitude)}000000`
  return `-${stripLeadingZeros(addSmallToDecimal(`${String(magnitude - 1)}000000`, 1_000_000 - nanosecondRemainder))}`
}

function formatIso(timestamp: Timestamp): string {
  const date = new Date(timestamp.milliseconds)
  if (!Number.isFinite(date.getTime())) throw new Error('Timestamp is outside the supported JavaScript Date range.')
  if (timestamp.nanosecondRemainder === 0) return date.toISOString()

  const millisecondsWithinSecond = ((timestamp.milliseconds % 1_000) + 1_000) % 1_000
  const nanosecondsWithinSecond = millisecondsWithinSecond * 1_000_000 + timestamp.nanosecondRemainder
  const fraction = String(nanosecondsWithinSecond).padStart(9, '0').replace(/0+$/, '')
  return `${date.toISOString().slice(0, -5)}.${fraction}Z`
}

function formatMicroseconds(nanoseconds: string): string {
  const negative = nanoseconds.startsWith('-')
  const magnitude = negative ? nanoseconds.slice(1) : nanoseconds
  const { quotient, remainder } = divideDecimal(magnitude, 1_000)
  if (!remainder) return `${negative ? '-' : ''}${quotient}`
  const fraction = String(remainder).padStart(3, '0').replace(/0+$/, '')
  return `${negative ? '-' : ''}${quotient}.${fraction}`
}

function buildResult(timestamp: Timestamp): string {
  const nanoseconds = nanosecondsAsDecimal(timestamp)
  const unixMilliseconds = timestamp.milliseconds + timestamp.nanosecondRemainder / 1_000_000
  return JSON.stringify({
    iso: formatIso(timestamp),
    unixSeconds: unixMilliseconds / 1_000,
    unixMilliseconds,
    unixMicroseconds: formatMicroseconds(nanoseconds),
    unixNanoseconds: nanoseconds,
  })
}

function parseEpoch(input: string, unit: string): Timestamp {
  const limit = MAX_TIMESTAMP_BY_UNIT[unit]
  if (!limit) throw new Error('unit must be seconds, milliseconds, microseconds, or nanoseconds.')
  if (!/^-?(?:0|[1-9]\d*)$/.test(input)) throw new Error('Unix timestamp must be a whole number.')
  const negative = input.startsWith('-')
  const magnitude = negative ? input.slice(1) : input
  if (decimalExceeds(magnitude, limit)) throw new Error('Timestamp is outside the supported JavaScript Date range.')

  if (unit === 'seconds') return normalizeTimestamp(Number(input) * 1_000, 0)
  if (unit === 'milliseconds') return normalizeTimestamp(Number(input), 0)

  const divisor = unit === 'microseconds' ? 1_000 : 1_000_000
  const nanosecondsPerRemainder = unit === 'microseconds' ? 1_000 : 1
  const { quotient, remainder } = divideDecimal(magnitude, divisor)
  const wholeMilliseconds = Number(quotient)
  const subMillisecondNanoseconds = remainder * nanosecondsPerRemainder
  if (!negative) return normalizeTimestamp(wholeMilliseconds, subMillisecondNanoseconds)
  if (subMillisecondNanoseconds === 0) return normalizeTimestamp(-wholeMilliseconds, 0)
  return normalizeTimestamp(-wholeMilliseconds - 1, 1_000_000 - subMillisecondNanoseconds)
}

export function run(input: string, options: ToolOptions = {}): string {
  if (typeof input !== 'string' || input.length === 0 || input.length > 100) throw new Error('Input must contain 1 to 100 characters.')
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new Error('Options must be an object.')
  const unknown = Object.keys(options).find(key => !['mode', 'unit'].includes(key))
  if (unknown) throw new Error(`Unknown option: ${unknown}.`)
  for (const [key, value] of Object.entries(options)) if (typeof value !== 'string') throw new Error(`${key} must be a string.`)

  const mode = options.mode ?? 'iso-to-epoch'
  if (mode === 'iso-to-epoch') return buildResult(parseIsoWithZone(input))
  if (mode !== 'epoch-to-iso') throw new Error('mode must be iso-to-epoch or epoch-to-iso.')
  const unit = options.unit ?? 'seconds'
  return buildResult(parseEpoch(input, unit))
}
