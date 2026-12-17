import YAML from 'yaml'

const MAX_INPUT_LENGTH = 1_000_000
const MAX_ALIAS_COUNT = 100
const DEFAULT_INDENT = 2
const MAX_INDENT = 8

function sortObjectKeys(value: unknown, seen = new WeakMap<object, unknown>()): unknown {
  if (value === null || typeof value !== 'object') return value
  const existing = seen.get(value)
  if (existing !== undefined) return existing

  if (Array.isArray(value)) {
    const sorted: unknown[] = []
    seen.set(value, sorted)
    for (const item of value) sorted.push(sortObjectKeys(item, seen))
    return sorted
  }

  const sorted: Record<string, unknown> = {}
  seen.set(value, sorted)
  for (const key of Object.keys(value).sort((left, right) => left < right ? -1 : left > right ? 1 : 0)) {
    Object.defineProperty(sorted, key, {
      value: sortObjectKeys((value as Record<string, unknown>)[key], seen),
      enumerable: true,
      configurable: true,
      writable: true,
    })
  }
  return sorted
}

export function run(input: string, options: Record<string, string>): string {
  if (!input.trim()) throw new Error('Paste YAML data to format.')
  if (input.length > MAX_INPUT_LENGTH) {
    throw new Error(`YAML input is too large. The limit is ${MAX_INPUT_LENGTH.toLocaleString('en-US')} characters.`)
  }

  const rawIndent = options.indent ?? String(DEFAULT_INDENT)
  if (!/^[1-8]$/.test(rawIndent)) {
    throw new Error(`Indent must be a whole number between 1 and ${MAX_INDENT} spaces.`)
  }
  const sortKeysOption = options.sortKeys ?? 'false'
  if (sortKeysOption !== 'true' && sortKeysOption !== 'false') {
    throw new Error('Sort keys must be either true or false.')
  }

  const document = YAML.parseDocument(input, { uniqueKeys: true })
  if (document.errors.length) throw new Error(document.errors.map(error => error.message).join('\n'))

  let value: unknown
  try {
    value = document.toJS({ maxAliasCount: MAX_ALIAS_COUNT })
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    throw new Error(`Could not resolve YAML data safely: ${detail}`)
  }

  const outputValue = sortKeysOption === 'true' ? sortObjectKeys(value) : value
  try {
    return YAML.stringify(outputValue, { indent: Number(rawIndent), lineWidth: 0 })
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    throw new Error(`Could not serialize YAML data: ${detail}`)
  }
}
