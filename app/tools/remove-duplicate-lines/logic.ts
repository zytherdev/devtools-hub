import type { ToolOptions } from '@/app/tools/types'

const MAX_INPUT_CHARACTERS = 1_000_000
const MAX_LINES = 100_000

function booleanOption(value: string | undefined, name: string, fallback: boolean): boolean {
  const candidate = value ?? String(fallback)
  if (candidate !== 'true' && candidate !== 'false') throw new Error(`${name} must be true or false.`)
  return candidate === 'true'
}

function splitLines(input: string): string[] {
  const normalized = input.replace(/\r\n?|\u2028|\u2029/g, '\n')
  const lines = normalized.split('\n')
  // Treat one final line terminator as the file ending, not another record.
  if (normalized.endsWith('\n')) lines.pop()
  return lines
}

export function countLines(input: string): number {
  return input === '' ? 0 : splitLines(input).length
}

export function run(input: string, options: ToolOptions = {}): string {
  if (typeof input !== 'string') throw new Error('Input must be text.')
  if (input.length > MAX_INPUT_CHARACTERS) throw new Error('Input exceeds the 1,000,000-character limit.')
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new Error('Options must be an object.')
  const allowed = new Set(['caseSensitive', 'trimWhitespace', 'keepEmpty'])
  const unknown = Object.keys(options).find(key => !allowed.has(key))
  if (unknown) throw new Error(`Unknown option: ${unknown}.`)
  for (const [key, value] of Object.entries(options)) if (typeof value !== 'string') throw new Error(`${key} must be a string.`)

  const caseSensitive = booleanOption(options.caseSensitive, 'caseSensitive', true)
  const trimWhitespace = booleanOption(options.trimWhitespace, 'trimWhitespace', false)
  const keepEmpty = booleanOption(options.keepEmpty, 'keepEmpty', false)
  if (input === '') return ''
  const lines = splitLines(input)
  if (lines.length > MAX_LINES) throw new Error(`Input may contain at most ${MAX_LINES.toLocaleString('en-US')} lines.`)

  const seen = new Set<string>()
  const unique: string[] = []
  for (const original of lines) {
    const line = trimWhitespace ? original.trim() : original
    if (!keepEmpty && line === '') continue
    const key = caseSensitive ? line : line.toLocaleLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    unique.push(line)
  }
  const output = unique.join('\n')
  // A separator is required to represent a final empty record; without it,
  // a trailing empty line (or a single empty line) collapses to no output.
  return keepEmpty && unique.at(-1) === '' ? `${output}\n` : output
}
