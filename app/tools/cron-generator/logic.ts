import type { ToolOptions } from '@/app/tools/types'

type Field = { key: string; label: string; minimum: number; maximum: number; unit: string }
const FIELDS: Field[] = [
  { key: 'minute', label: 'Minute', minimum: 0, maximum: 59, unit: 'minute' },
  { key: 'hour', label: 'Hour', minimum: 0, maximum: 23, unit: 'hour' },
  { key: 'dayOfMonth', label: 'Day of month', minimum: 1, maximum: 31, unit: 'day of the month' },
  { key: 'month', label: 'Month', minimum: 1, maximum: 12, unit: 'month' },
  { key: 'dayOfWeek', label: 'Day of week', minimum: 0, maximum: 7, unit: 'day of the week' },
]
const DEFAULTS: Record<string, string> = {
  minute: '0', hour: '9', dayOfMonth: '*', month: '*', dayOfWeek: '1-5',
}

function validField(value: string, field: Field): boolean {
  if (value.length === 0 || value.length > 128) return false
  const tokens = value.split(',')
  if (tokens.some(token => token.length === 0)) return false
  return tokens.every(token => {
    const match = /^(\*|\d+(?:-\d+)?)(?:\/(\d+))?$/.exec(token)
    if (!match) return false
    const [, range, stepText] = match
    if (stepText && (!Number.isSafeInteger(Number(stepText)) || Number(stepText) < 1)) return false
    if (stepText && range !== '*' && !range.includes('-')) return false
    if (range === '*') return true
    const bounds = range.split('-').map(Number)
    if (bounds.some(bound => !Number.isInteger(bound) || bound < field.minimum || bound > field.maximum)) return false
    return bounds.length === 1 || bounds[0] <= bounds[1]
  })
}

function readValues(options: ToolOptions): string[] {
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new Error('Options must be an object.')
  const allowed = new Set(FIELDS.map(field => field.key))
  const unknown = Object.keys(options).find(key => !allowed.has(key))
  if (unknown) throw new Error(`Unknown option: ${unknown}.`)
  return FIELDS.map(field => {
    const value = options[field.key] ?? DEFAULTS[field.key]
    if (typeof value !== 'string' || !validField(value, field)) {
      throw new Error(`${field.key} must use valid cron syntax with values from ${field.minimum} to ${field.maximum}.`)
    }
    return value
  })
}

function describe(value: string, field: Field): string {
  if (value === '*') return `every ${field.unit}`
  const step = /^\*\/(\d+)$/.exec(value)
  if (step) return `every ${step[1]} ${field.unit}(s)`
  return `selected ${field.unit}(s): ${value}`
}

function expandField(value: string, field: Field): Set<number> {
  const values = new Set<number>()
  for (const token of value.split(',')) {
    const [base, stepText] = token.split('/')
    const step = stepText ? Number(stepText) : 1
    const [start, end] = base === '*'
      ? [field.minimum, field.maximum]
      : base.includes('-')
        ? base.split('-').map(Number) as [number, number]
        : [Number(base), Number(base)]
    for (let value = start; value <= end; value += step) values.add(value)
  }
  return values
}

/** Return upcoming matching instants using UTC, making previews repeatable across machines. */
export function getUpcomingRuns(options: ToolOptions = {}, after: Date = new Date(), count = 5): string[] {
  if (!(after instanceof Date) || !Number.isFinite(after.getTime())) throw new Error('The reference date must be valid.')
  if (!Number.isInteger(count) || count < 1 || count > 10) throw new Error('The number of previews must be from 1 to 10.')
  const values = readValues(options)
  const expanded = FIELDS.map((field, index) => expandField(values[index], field))
  const [minuteSet, hourSet, dayOfMonthValues, monthValues, dayOfWeekValues] = expanded
  const minuteValues = [...minuteSet].sort((a, b) => a - b)
  const hourValues = [...hourSet].sort((a, b) => a - b)
  const dayOfMonthWildcard = values[2].startsWith('*')
  const dayOfWeekWildcard = values[4].startsWith('*')
  const results: string[] = []
  const afterTime = after.getTime()
  const firstMinute = Date.UTC(after.getUTCFullYear(), after.getUTCMonth(), after.getUTCDate(), after.getUTCHours(), after.getUTCMinutes()) + 60_000
  const firstDate = new Date(firstMinute)

  // A full Gregorian cycle covers every possible calendar alignment, including leap days.
  for (let dayOffset = 0; dayOffset <= 146_097 && results.length < count; dayOffset++) {
    const day = new Date(Date.UTC(firstDate.getUTCFullYear(), firstDate.getUTCMonth(), firstDate.getUTCDate() + dayOffset))
    const monthMatches = monthValues.has(day.getUTCMonth() + 1)
    const domMatches = dayOfMonthValues.has(day.getUTCDate())
    const weekday = day.getUTCDay()
    const dowMatches = dayOfWeekValues.has(weekday) || (weekday === 0 && dayOfWeekValues.has(7))
    const dayMatches = dayOfMonthWildcard && dayOfWeekWildcard
      ? true
      : dayOfMonthWildcard
        ? dowMatches
        : dayOfWeekWildcard
          ? domMatches
          : domMatches || dowMatches
    if (!monthMatches || !dayMatches) continue

    for (const hour of hourValues) {
      for (const minute of minuteValues) {
        const candidate = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), hour, minute)
        if (candidate > afterTime) results.push(new Date(candidate).toISOString())
        if (results.length === count) break
      }
      if (results.length === count) break
    }
  }
  return results
}

export function run(input: string, options: ToolOptions = {}): string {
  if (typeof input !== 'string' || input.length !== 0) throw new Error('This tool does not accept input text.')
  const values = readValues(options)
  const expression = values.join(' ')
  const details = FIELDS.map((field, index) => `- ${field.label}: ${describe(values[index], field)}.`)
  details.push('- Traditional cron treats restricted day-of-month and day-of-week fields with OR semantics.')
  const upcoming = getUpcomingRuns(options)
  const times = upcoming.length ? upcoming.map(time => `- ${time}`).join('\n') : '- No matching date found within a 400-year calendar cycle.'
  return `Cron expression: ${expression}\nSchedule details:\n${details.join('\n')}\nNext run times (UTC):\n${times}\n`
}
