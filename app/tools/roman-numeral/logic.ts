import type { ToolOptions } from '@/app/tools/types'

const ROMAN_VALUES: Array<[string, number]> = [
  ['M', 1000], ['CM', 900], ['D', 500], ['CD', 400], ['C', 100], ['XC', 90], ['L', 50], ['XL', 40], ['X', 10], ['IX', 9], ['V', 5], ['IV', 4], ['I', 1],
]
const MAX_ITEMS = 100
const MAX_INPUT_LENGTH = 1000

function toRoman(value: number): string {
  let remainder = value
  let output = ''
  for (const [symbol, amount] of ROMAN_VALUES) {
    while (remainder >= amount) {
      output += symbol
      remainder -= amount
    }
  }
  return output
}

function fromRoman(input: string): number {
  const roman = input.replace(/[a-z]/g, character => String.fromCharCode(character.charCodeAt(0) - 32))
  if (roman.length === 0 || roman.length > 15 || !/^[IVXLCDM]+$/.test(roman)) throw new Error('Enter a Roman numeral using I, V, X, L, C, D, and M.')
  let total = 0
  let index = 0
  for (const [symbol, amount] of ROMAN_VALUES) {
    while (roman.startsWith(symbol, index)) {
      total += amount
      index += symbol.length
    }
  }
  if (index !== roman.length || total < 1 || total > 3999 || toRoman(total) !== roman) throw new Error('Roman numeral is not in canonical form (range I to MMMCMXCIX).')
  return total
}

function convertOne(input: string, mode: string): string {
  if (mode === 'arabic-to-roman') {
    if (!/^(?:0|[1-9]\d*)$/.test(input)) throw new Error('Enter a whole Arabic number from 1 to 3999.')
    const number = Number(input)
    if (!Number.isInteger(number) || number < 1 || number > 3999) throw new Error('Arabic number must be from 1 to 3999.')
    return toRoman(number)
  }
  return String(fromRoman(input))
}

export function run(input: string, options: ToolOptions = {}): string {
  if (typeof input !== 'string' || input.trim().length === 0 || input.length > MAX_INPUT_LENGTH) throw new Error(`Input must contain 1 to ${MAX_INPUT_LENGTH} characters.`)
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new Error('Options must be an object.')
  const unknown = Object.keys(options).find(key => key !== 'mode')
  if (unknown) throw new Error(`Unknown option: ${unknown}.`)
  if (options.mode !== undefined && typeof options.mode !== 'string') throw new Error('mode must be a string.')
  const mode = options.mode ?? 'arabic-to-roman'
  if (mode !== 'arabic-to-roman' && mode !== 'roman-to-arabic') throw new Error('mode must be arabic-to-roman or roman-to-arabic.')

  const values = input.trim().split(/[\s,;]+/)
  if (values.length > MAX_ITEMS) throw new Error(`Enter no more than ${MAX_ITEMS} values at a time.`)
  return values.map((value, index) => {
    try {
      return convertOne(value, mode)
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : 'Could not convert this value.'
      throw new Error(values.length > 1 ? `Value ${index + 1}: ${detail}` : detail)
    }
  }).join('\n')
}
