import type { ToolOptions } from '@/app/tools/types'

const MAX_INPUT_CHARACTERS = 100_000
const CURRENCY_WORDS: Record<string, string> = {
  '$': 'dollar',
  '€': 'euro',
  '£': 'pound',
  '¥': 'yen',
  '₹': 'rupee',
  '₩': 'won',
  '₽': 'ruble',
}

function parseMaximum(value: string | undefined): number {
  if (value === undefined) return 80
  if (typeof value !== 'string' || !/^\d+$/.test(value)) throw new Error('maxLength must be a whole number from 1 to 200.')
  const parsed = Number(value)
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > 200) throw new Error('maxLength must be a whole number from 1 to 200.')
  return parsed
}

function exceedsInputLimit(input: string): boolean {
  if (input.length <= MAX_INPUT_CHARACTERS) return false
  let characters = 0
  for (const character of input) {
    characters += Number(character.length > 0)
    if (characters > MAX_INPUT_CHARACTERS) return true
  }
  return false
}

export function run(input: string, options: ToolOptions = {}): string {
  if (typeof input !== 'string') throw new Error('Input must be text.')
  if (exceedsInputLimit(input)) throw new Error(`Input must be no more than ${MAX_INPUT_CHARACTERS.toLocaleString('en-US')} characters.`)
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new Error('Options must be an object.')
  const allowed = new Set(['separator', 'maxLength', 'lowercase'])
  const unknown = Object.keys(options).find(key => !allowed.has(key))
  if (unknown) throw new Error(`Unknown option: ${unknown}.`)
  for (const [key, value] of Object.entries(options)) if (typeof value !== 'string') throw new Error(`${key} must be a string.`)

  const separator = options.separator ?? '-'
  if (!['-', '_'].includes(separator)) throw new Error('separator must be a hyphen (-) or underscore (_).')
  const maxLength = parseMaximum(options.maxLength)
  const lowercase = options.lowercase ?? 'true'
  if (lowercase !== 'true' && lowercase !== 'false') throw new Error('lowercase must be true or false.')

  // Preserve common currency symbols as searchable words instead of erasing them.
  const withCurrencyWords = input.replace(/[$€£¥₹₩₽]/gu, symbol => CURRENCY_WORDS[symbol] ?? symbol)
  // Treat commas between a number and a three-digit group as thousands separators.
  const withoutGroupingCommas = withCurrencyWords.replace(/(?<=\p{N}),(?=\p{N}{3}(?:\P{N}|$))/gu, '')
  const decomposed = withoutGroupingCommas.normalize('NFD')
  // Strip accent marks from Latin letters without deleting meaningful vowel
  // signs and diacritics used by other writing systems (for example Devanagari
  // and Arabic). Marks not attached to a letter or number are discarded below.
  const withoutLatinDiacritics = decomposed.replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
  const withAttachedMarks = withoutLatinDiacritics.replace(/(^|[^\p{L}\p{N}\p{M}])\p{M}+/gu, '$1')
  const caseAdjusted = lowercase === 'true' ? withAttachedMarks.toLocaleLowerCase() : withAttachedMarks
  const normalizedSlug = caseAdjusted
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, separator)
    .replace(new RegExp(`^\\${separator}+|\\${separator}+$`, 'g'), '')
  const slug = Array.from(normalizedSlug)
    .slice(0, maxLength)
    .join('')
    .replace(new RegExp(`\\${separator}+$`, 'g'), '')
  return slug
}
