import YAML from 'yaml'

const MAX_INPUT_LENGTH = 1_000_000
const MAX_OUTPUT_LENGTH = 5_000_000
const MAX_ALIAS_COUNT = 50
const MAX_NESTING_DEPTH = 200
const MAX_SAFE_INTEGER = BigInt(Number.MAX_SAFE_INTEGER)
const MIN_SAFE_INTEGER = BigInt(Number.MIN_SAFE_INTEGER)

function getIndent(options: Record<string, string>): number {
  const value = options.indent
  if (value === undefined) return 2
  if (!/^[1-8]$/.test(value)) {
    throw new Error('Indent must be a whole number from 1 to 8.')
  }
  return Number(value)
}

function jsonCompatibleMappings(value: unknown, ancestors = new WeakSet<object>(), depth = 0): unknown {
  if (value === null || typeof value !== 'object') return value
  if (depth >= MAX_NESTING_DEPTH) {
    throw new Error(`YAML nesting exceeds the supported limit of ${MAX_NESTING_DEPTH} levels.`)
  }
  if (ancestors.has(value)) {
    throw new Error('YAML contains a recursive alias, which cannot be represented in JSON.')
  }

  if (Array.isArray(value)) {
    ancestors.add(value)
    try {
      return value.map(item => jsonCompatibleMappings(item, ancestors, depth + 1))
    } finally {
      ancestors.delete(value)
    }
  }

  if (value instanceof Map) {
    ancestors.add(value)
    try {
      const result: Record<string, unknown> = Object.create(null) as Record<string, unknown>
      for (const [key, item] of value) {
        if (typeof key !== 'string') {
          throw new Error('YAML mapping keys must be strings to be represented in JSON; quote non-string keys.')
        }
        result[key] = jsonCompatibleMappings(item, ancestors, depth + 1)
      }
      return result
    } finally {
      ancestors.delete(value)
    }
  }

  return value
}

function validateJsonValues(value: unknown, ancestors = new WeakSet<object>(), depth = 0): void {
  if (typeof value === 'number' && !Number.isFinite(value)) {
    throw new Error('YAML contains a non-finite number, which JSON cannot represent; replace it with a finite number or quote it as text.')
  }
  if (typeof value === 'bigint') {
    if (value > MAX_SAFE_INTEGER || value < MIN_SAFE_INTEGER) {
      throw new Error('YAML integer is outside JavaScript’s safe range; convert it to a quoted string to preserve its exact value.')
    }
    return
  }
  if (value === null || typeof value !== 'object') return
  if (depth >= MAX_NESTING_DEPTH) {
    throw new Error(`YAML nesting exceeds the supported limit of ${MAX_NESTING_DEPTH} levels.`)
  }
  if (ancestors.has(value)) {
    throw new Error('YAML contains a recursive alias, which cannot be represented in JSON.')
  }

  ancestors.add(value)
  for (const child of Array.isArray(value) ? value : Object.values(value)) {
    validateJsonValues(child, ancestors, depth + 1)
  }
  ancestors.delete(value)
}

export function run(input: string, options: Record<string, string>): string {
  if (!input.trim()) throw new Error('Paste data to process.')
  if (input.length > MAX_INPUT_LENGTH) {
    throw new Error(`Input exceeds the ${MAX_INPUT_LENGTH.toLocaleString()} character limit.`)
  }

  const indent = getIndent(options)
  const document = YAML.parseDocument(input, {
    intAsBigInt: true,
  })
  if (document.errors.length > 0) throw document.errors[0]

  let value: unknown
  try {
    value = document.toJS({
      intAsBigInt: true,
      mapAsMap: true,
      maxAliasCount: MAX_ALIAS_COUNT,
    })
  } catch (cause) {
    if (cause instanceof Error && /Excessive alias count/i.test(cause.message)) {
      throw new Error(`YAML exceeds the ${MAX_ALIAS_COUNT} alias limit; reduce aliases or expand the referenced values.`)
    }
    throw cause
  }
  value = jsonCompatibleMappings(value)
  validateJsonValues(value)

  const output = JSON.stringify(value, (_key, item: unknown) => {
    if (typeof item === 'bigint') return Number(item)
    return item
  }, indent)
  if (output.length > MAX_OUTPUT_LENGTH) {
    throw new Error(`JSON output exceeds the ${MAX_OUTPUT_LENGTH.toLocaleString()} character limit.`)
  }
  return output
}
