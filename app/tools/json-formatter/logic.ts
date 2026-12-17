import { stringify as stringifyYAML } from 'yaml'

export const MAX_INPUT_CHARS = 1_000_000
const MAX_JSON_DEPTH = 100
const MAX_OUTPUT_CHARS = 5_000_000

type JsonPrimitive = string | number | boolean | null
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue }

export type FormatterMode = 'format' | 'minify' | 'validate' | 'sort' | 'csv' | 'yaml' | 'escape' | 'unescape'
export type FormatterOptions = {
  mode?: FormatterMode
  indentSize?: number
  escapeFormulaInjection?: boolean
}

export type DuplicateJSONKey = {
  key: string
  line: number
  column: number
  firstLine: number
  firstColumn: number
}

function checkInput(code: string): void {
  if (typeof code !== 'string') throw new Error('Input must be a string.')
  if (code.length > MAX_INPUT_CHARS) throw new Error(`Input exceeds the ${MAX_INPUT_CHARS.toLocaleString()} character limit.`)
}

export function findDuplicateJSONKeys(code: string): DuplicateJSONKey[] {
  checkInput(code)
  const stack: Array<{ type: 'object' | 'array'; keys?: Map<string, { line: number; column: number }> }> = []
  const duplicates: DuplicateJSONKey[] = []
  let index = 0
  let line = 1
  let column = 1

  while (index < code.length) {
    const character = code[index]
    if (character === '"') {
      const start = index
      const keyLine = line
      const keyColumn = column
      let end = index + 1
      while (end < code.length) {
        if (code[end] === '\\') end += 2
        else if (code[end] === '"') break
        else end += 1
      }

      let next = end + 1
      while (next < code.length && /\s/.test(code[next])) next += 1
      if (code[next] === ':' && stack.at(-1)?.type === 'object') {
        const key = JSON.parse(code.slice(start, end + 1)) as string
        const keys = stack.at(-1)!.keys!
        const first = keys.get(key)
        if (first) duplicates.push({ key, line: keyLine, column: keyColumn, firstLine: first.line, firstColumn: first.column })
        else keys.set(key, { line: keyLine, column: keyColumn })
      }

      for (let cursor = start; cursor <= end; cursor += 1) column += 1
      index = end + 1
      continue
    }

    if (character === '{') stack.push({ type: 'object', keys: new Map() })
    else if (character === '[') stack.push({ type: 'array' })
    else if (character === '}' || character === ']') stack.pop()

    if (character === '\n') {
      line += 1
      column = 1
    } else {
      column += 1
    }
    index += 1
  }

  return duplicates
}

function describeDuplicateJSONKey(duplicate: DuplicateJSONKey): string {
  return `Duplicate object key ${JSON.stringify(duplicate.key)} at line ${duplicate.line}, column ${duplicate.column} (first declared at line ${duplicate.firstLine}, column ${duplicate.firstColumn}). Formatting would discard an earlier value.`
}

function parseJSON(code: string, options: { requireExactNumbers?: boolean; allowDuplicateKeys?: boolean } = {}): JsonValue {
  checkInput(code)
  if (!code.trim()) throw new Error('Input is empty.')

  let parsed: JsonValue
  try {
    parsed = JSON.parse(code) as JsonValue
  } catch (cause) {
    throw new Error(`Invalid JSON: ${(cause as Error).message}`)
  }

  const duplicateKeys = findDuplicateJSONKeys(code)
  if (!options.allowDuplicateKeys && duplicateKeys.length > 0) {
    throw new Error(describeDuplicateJSONKey(duplicateKeys[0]))
  }
  if (options.requireExactNumbers !== false) assertExactJSONNumbers(code)
  assertJSONDepth(parsed)
  return parsed
}

function normalizeDecimal(token: string): string | null {
  const exponentIndex = token.search(/[eE]/)
  const mantissa = exponentIndex === -1 ? token : token.slice(0, exponentIndex)
  const exponent = exponentIndex === -1 ? 0 : Number(token.slice(exponentIndex + 1))
  if (!Number.isFinite(exponent)) return null

  const negative = mantissa.startsWith('-')
  const unsigned = negative ? mantissa.slice(1) : mantissa
  const [whole, fraction = ''] = unsigned.split('.')
  let digits = `${whole}${fraction}`.replace(/^0+/, '')
  if (!digits) return '0'

  const withoutTrailingZeros = digits.replace(/0+$/, '')
  const trailingZeroCount = digits.length - withoutTrailingZeros.length
  digits = withoutTrailingZeros
  const power = exponent - fraction.length + trailingZeroCount
  return `${negative ? '-' : ''}${digits}e${power}`
}

function assertExactJSONNumbers(code: string): void {
  const numberPattern = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y
  let index = 0

  while (index < code.length) {
    const character = code[index]
    if (character === '"') {
      index += 1
      while (index < code.length) {
        if (code[index] === '\\') {
          index += 2
        } else if (code[index++] === '"') {
          break
        }
      }
      continue
    }

    if (character === '-' || (character >= '0' && character <= '9')) {
      numberPattern.lastIndex = index
      const match = numberPattern.exec(code)
      if (match) {
        const token = match[0]
        const value = Number(token)
        if (
          !Number.isFinite(value) ||
          (token.startsWith('-') && value === 0) ||
          normalizeDecimal(token) !== normalizeDecimal(String(value))
        ) {
          throw new Error('A JSON number cannot be represented exactly by JavaScript without changing its value. Quote the value to preserve it as text.')
        }
        index = numberPattern.lastIndex
        continue
      }
    }

    index += 1
  }
}

function assertJSONDepth(value: JsonValue): void {
  const pending: Array<{ value: JsonValue; depth: number }> = [{ value, depth: 0 }]
  while (pending.length) {
    const current = pending.pop()!
    if (current.depth > MAX_JSON_DEPTH) {
      throw new Error(`JSON nesting exceeds the maximum depth of ${MAX_JSON_DEPTH}.`)
    }
    if (current.value !== null && typeof current.value === 'object') {
      for (const child of Array.isArray(current.value) ? current.value : Object.values(current.value)) {
        pending.push({ value: child, depth: current.depth + 1 })
      }
    }
  }
}

function validateIndent(indent: number): number {
  if (!Number.isInteger(indent) || indent < 0 || indent > 10) {
    throw new Error('Indent size must be an integer from 0 to 10.')
  }
  return indent
}

function ensureOutput(output: string): string {
  if (output.length > MAX_OUTPUT_CHARS) {
    throw new Error(`Output exceeds the ${MAX_OUTPUT_CHARS.toLocaleString()} character limit.`)
  }
  return output
}

export function formatJSON(code: string, indent = 2): string {
  const parsed = parseJSON(code)
  return ensureOutput(JSON.stringify(parsed, null, validateIndent(indent)))
}

export function minifyJSON(code: string): string {
  return ensureOutput(JSON.stringify(parseJSON(code)))
}

export function validateJSON(code: string): { valid: boolean; error?: string; duplicateKeys?: DuplicateJSONKey[] } {
  try {
    parseJSON(code, { requireExactNumbers: false, allowDuplicateKeys: true })
    const duplicateKeys = findDuplicateJSONKeys(code)
    return duplicateKeys.length > 0 ? { valid: true, duplicateKeys } : { valid: true }
  } catch (cause) {
    return { valid: false, error: (cause as Error).message }
  }
}

export function escapeJSON(code: string): string {
  checkInput(code)
  return ensureOutput(code.replace(/[\\"\u0000-\u001f]/g, character => {
    switch (character) {
      case '\\': return '\\\\'
      case '"': return '\\"'
      case '\b': return '\\b'
      case '\f': return '\\f'
      case '\n': return '\\n'
      case '\r': return '\\r'
      case '\t': return '\\t'
      default: return `\\u${character.charCodeAt(0).toString(16).padStart(4, '0')}`
    }
  }))
}

export function unescapeJSON(code: string): string {
  checkInput(code)
  try {
    // Parsing a JSON string literal rejects incomplete/unknown escapes and raw controls.
    return JSON.parse(`"${code}"`) as string
  } catch (cause) {
    throw new Error(`Invalid JSON escape sequence: ${(cause as Error).message}`)
  }
}

function sortObject(value: JsonValue): JsonValue {
  if (Array.isArray(value)) return value.map(sortObject)
  if (value !== null && typeof value === 'object') {
    // A null-prototype object safely preserves an own "__proto__" key.
    const sorted: Record<string, JsonValue> = Object.create(null) as Record<string, JsonValue>
    for (const key of Object.keys(value).sort()) sorted[key] = sortObject(value[key])
    return sorted
  }
  return value
}

export function sortJSONKeys(code: string, indent = 2): string {
  const sorted = sortObject(parseJSON(code))
  return ensureOutput(JSON.stringify(sorted, null, validateIndent(indent)))
}

function csvValue(value: JsonValue): string {
  if (value === null) return 'null'
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return JSON.stringify(value)
}

function encodeCSVCell(value: string, protectFormulas: boolean): string {
  // Spreadsheet applications may trim leading whitespace/control characters before interpreting formulas.
  const safeValue = protectFormulas && /^[\u0000-\u0020\uFEFF]*[=+@-]/.test(value) ? `'${value}` : value
  return `"${safeValue.replace(/"/g, '""')}"`
}

export function jsonToCSV(code: string, options: { escapeFormulaInjection?: boolean } = {}): string {
  const parsed = parseJSON(code)
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('JSON for CSV conversion must be a non-empty array of objects.')
  }
  if (parsed.some(row => row === null || typeof row !== 'object' || Array.isArray(row))) {
    throw new Error('Every row in the JSON array must be an object.')
  }

  const rows = parsed as Array<Record<string, JsonValue>>
  const headers = [...new Set(rows.flatMap(row => Object.keys(row)))]
  if (headers.length === 0) throw new Error('CSV conversion requires at least one object property.')
  if (typeof options.escapeFormulaInjection !== 'undefined' && typeof options.escapeFormulaInjection !== 'boolean') {
    throw new Error('CSV formula-injection protection option must be a boolean.')
  }
  const protectFormulas = options.escapeFormulaInjection !== false
  const encode = (value: string) => encodeCSVCell(value, protectFormulas)
  const output = [
    headers.map(encode).join(','),
    ...rows.map(row => headers.map(header => encode(Object.hasOwn(row, header) ? csvValue(row[header]) : '')).join(',')),
  ].join('\r\n')
  return ensureOutput(output)
}

export function jsonToYAML(code: string): string {
  const parsed = parseJSON(code)
  return ensureOutput(stringifyYAML(parsed, { lineWidth: 0 }))
}

export function run(input: string, options: FormatterOptions = {}): string {
  const mode = options.mode ?? 'format'
  switch (mode) {
    case 'format': return formatJSON(input, options.indentSize ?? 2)
    case 'minify': return minifyJSON(input)
    case 'validate': {
      const validation = validateJSON(input)
      if (!validation.valid) throw new Error(validation.error ?? 'Invalid JSON.')
      if (validation.duplicateKeys?.length) throw new Error(describeDuplicateJSONKey(validation.duplicateKeys[0]))
      return formatJSON(input, options.indentSize ?? 2)
    }
    case 'sort': return sortJSONKeys(input, options.indentSize ?? 2)
    case 'csv': return jsonToCSV(input, { escapeFormulaInjection: options.escapeFormulaInjection })
    case 'yaml': return jsonToYAML(input)
    case 'escape': return escapeJSON(input)
    case 'unescape': return unescapeJSON(input)
    default: throw new Error('Unsupported formatter mode.')
  }
}
