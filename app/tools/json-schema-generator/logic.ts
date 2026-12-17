import Ajv, { type AnySchema } from 'ajv'
import Ajv2020 from 'ajv/dist/2020'
import addFormats from 'ajv-formats'

type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue }
type Schema = Record<string, unknown>
type Draft = 'draft-07' | '2020-12'

const MAX_INPUT_LENGTH = 1_000_000
const MAX_SCHEMA_LENGTH = 250_000
const MAX_DEPTH = 100
const MAX_NODES = 100_000
const ALLOWED_OPTIONS = new Set(['mode', 'schema', 'draft', 'version', 'required', 'additionalProperties', 'inferEnums', 'indent', 'title'])

/** Infer a JSON Schema from JSON or validate JSON against a user-supplied schema. */
export function generateJsonSchema(input: string, options: Record<string, string> = {}): string {
  validateOptions(options)
  const mode = options.mode ?? 'infer'
  if (mode === 'validate') return validateJson(input, options)
  if (mode !== 'infer') throw new Error(`Unsupported mode "${mode}". Supported modes: infer, validate.`)
  if (options.schema?.trim()) throw new Error('The schema option is only used in validate mode.')
  if (typeof input !== 'string' || input.trim().length === 0) {
    throw new Error('Provide a JSON value to infer a schema from.')
  }
  if (input.length > MAX_INPUT_LENGTH) {
    throw new Error(`JSON input exceeds the ${MAX_INPUT_LENGTH.toLocaleString()}-character limit.`)
  }

  const indent = parseIndent(options.indent)
  const draft = parseDraft(options.draft ?? options.version)
  const requiredMode = options.required ?? 'observed'
  if (requiredMode !== 'observed' && requiredMode !== 'none') {
    throw new Error('Invalid required option. Use "observed" or "none".')
  }
  const additionalProperties = parseAdditionalProperties(options.additionalProperties)
  const inferEnums = parseBooleanOption(options.inferEnums, 'inferEnums', false)
  const title = options.title?.trim()
  if (title && title.length > 256) throw new Error('Title must be 256 characters or fewer.')

  const value = parseJson(input, 'input') as JsonValue
  assertJsonBounds(value, 'JSON input')

  let visitedNodes = 0
  const infer = (current: JsonValue, depth: number): Schema => {
    visitedNodes++
    if (visitedNodes > MAX_NODES) throw new Error(`JSON input exceeds the ${MAX_NODES.toLocaleString()}-node inference limit.`)
    if (depth > MAX_DEPTH) throw new Error(`JSON nesting exceeds the maximum depth of ${MAX_DEPTH}.`)

    if (current === null) return { type: 'null' }
    if (typeof current === 'boolean') return { type: 'boolean' }
    if (typeof current === 'string') return { type: 'string' }
    if (typeof current === 'number') return { type: Number.isInteger(current) ? 'integer' : 'number' }

    if (Array.isArray(current)) {
      if (current.length === 0) return { type: 'array', items: {} }
      if (inferEnums && current.length > 1 && current.every(isPrimitive)) {
        const values = [...new Map(current.map(value => [JSON.stringify(value), value])).values()]
        const firstType = primitiveType(current[0])
        if (values.length > 1 && current.every(value => primitiveType(value) === firstType)) {
          const enumType = firstType === 'number' && current.every(value => typeof value === 'number' && Number.isInteger(value))
            ? 'integer'
            : firstType
          values.sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right)))
          return { type: 'array', items: { type: enumType, enum: values } }
        }
      }
      const uniqueSchemas = new Map<string, Schema>()
      for (const item of current) {
        const itemSchema = infer(item, depth + 1)
        const key = JSON.stringify(itemSchema)
        if (!uniqueSchemas.has(key)) uniqueSchemas.set(key, itemSchema)
      }
      const alternatives = [...uniqueSchemas.entries()]
        .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
        .map(([, schema]) => schema)
      return { type: 'array', items: alternatives.length === 1 ? alternatives[0] : { anyOf: alternatives } }
    }

    const objectValue = current as { [key: string]: JsonValue }
    const properties: Record<string, Schema> = {}
    const keys = Object.keys(objectValue).sort()
    for (const key of keys) {
      Object.defineProperty(properties, key, {
        value: infer(objectValue[key], depth + 1),
        enumerable: true,
        configurable: true,
        writable: true,
      })
    }

    const schema: Schema = { type: 'object', properties }
    if (requiredMode === 'observed' && keys.length > 0) schema.required = keys
    schema.additionalProperties = additionalProperties
    return schema
  }

  const schema = infer(value, 0)
  if (title) schema.title = title
  if (draft === 'draft-07') {
    return JSON.stringify({ $schema: 'http://json-schema.org/draft-07/schema#', ...schema }, null, indent)
  }
  return JSON.stringify({ $schema: 'https://json-schema.org/draft/2020-12/schema', ...schema }, null, indent)
}

function validateJson(input: string, options: Record<string, string>): string {
  if (typeof input !== 'string' || input.trim().length === 0) throw new Error('Provide JSON data to validate.')
  if (input.length > MAX_INPUT_LENGTH) throw new Error(`JSON input exceeds the ${MAX_INPUT_LENGTH.toLocaleString()}-character limit.`)
  const schemaText = options.schema?.trim()
  if (!schemaText) throw new Error('Provide a JSON Schema in the schema option.')
  if (schemaText.length > MAX_SCHEMA_LENGTH) throw new Error(`JSON Schema exceeds the ${MAX_SCHEMA_LENGTH.toLocaleString()}-character limit.`)

  const data = parseJson(input, 'input') as JsonValue
  const schema = parseJson(schemaText, 'schema') as AnySchema
  assertExactJsonNumbers(input, 'JSON input')
  assertExactJsonNumbers(schemaText, 'JSON Schema')
  assertJsonBounds(data, 'JSON input')
  assertJsonBounds(schema, 'JSON Schema')

  const draft = getSchemaDraft(schema, options.draft ?? options.version)
  const validator = draft === 'draft-07'
    ? makeDraft7Validator()
    : make2020Validator()
  try {
    const validate = validator.compile(schema)
    const valid = validate(data)
    return JSON.stringify({
      mode: 'validate',
      valid: Boolean(valid),
      errors: valid ? [] : (validate.errors ?? []).slice(0, 1).map(error => ({
        instancePath: error.instancePath,
        schemaPath: error.schemaPath,
        keyword: error.keyword,
        message: error.message ?? 'does not satisfy the schema',
        params: error.params,
      })),
    }, null, 2)
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'unknown schema compilation error'
    throw new Error(`Invalid or unsupported JSON Schema: ${detail}`)
  }
}

function makeDraft7Validator(): Ajv {
  const validator = new Ajv({ allErrors: false, strict: false, validateSchema: true, addUsedSchema: false })
  addFormats(validator)
  return validator
}

function make2020Validator(): Ajv2020 {
  const validator = new Ajv2020({ allErrors: false, strict: false, validateSchema: true, addUsedSchema: false })
  addFormats(validator)
  return validator
}

function parseJson(input: string, label: string): unknown {
  try {
    return JSON.parse(input) as unknown
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'unknown parse error'
    throw new Error(`Invalid JSON ${label}: ${detail}`)
  }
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

/** Prevent JSON.parse rounding or overflowing numeric tokens before Ajv sees them. */
function assertExactJsonNumbers(source: string, label: string): void {
  const numberPattern = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y
  let index = 0

  while (index < source.length) {
    const character = source[index]
    if (character === '"') {
      index += 1
      while (index < source.length) {
        if (source[index] === '\\') index += 2
        else if (source[index++] === '"') break
      }
      continue
    }

    if (character === '-' || (character >= '0' && character <= '9')) {
      numberPattern.lastIndex = index
      const match = numberPattern.exec(source)
      if (match) {
        const token = match[0]
        const value = Number(token)
        if (
          !Number.isFinite(value) ||
          (token.startsWith('-') && value === 0) ||
          normalizeDecimal(token) !== normalizeDecimal(String(value))
        ) {
          throw new Error(`${label} contains a number that JavaScript would change while parsing (${token}). Revise the value to avoid precision loss.`)
        }
        index = numberPattern.lastIndex
        continue
      }
    }

    index += 1
  }
}

function assertJsonBounds(root: unknown, label: string): void {
  const stack: Array<{ value: unknown; depth: number }> = [{ value: root, depth: 0 }]
  let visited = 0
  while (stack.length) {
    const item = stack.pop()!
    visited++
    if (visited > MAX_NODES) throw new Error(`${label} exceeds the ${MAX_NODES.toLocaleString()}-node limit.`)
    if (item.depth > MAX_DEPTH) throw new Error(`${label} nesting exceeds the maximum depth of ${MAX_DEPTH}.`)
    if (Array.isArray(item.value)) {
      for (const child of item.value) stack.push({ value: child, depth: item.depth + 1 })
    } else if (item.value && typeof item.value === 'object') {
      for (const child of Object.values(item.value)) stack.push({ value: child, depth: item.depth + 1 })
    }
  }
}

function validateOptions(options: Record<string, string>): void {
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new Error('Options must be an object.')
  for (const [key, value] of Object.entries(options)) {
    if (!ALLOWED_OPTIONS.has(key)) throw new Error(`Unknown option: "${key}".`)
    if (typeof value !== 'string') throw new Error(`Option "${key}" must be a string.`)
  }
}

function parseIndent(value: string | undefined): number {
  if (value === undefined || value === '') return 2
  if (!/^(?:[0-8])$/.test(value)) throw new Error('Invalid indent option. Use a whole number from 0 to 8.')
  return Number(value)
}

function parseDraft(value: string | undefined): Draft {
  if (value === undefined || value === '' || value === '2020-12' || value === 'draft-2020-12') return '2020-12'
  if (value === 'draft-07' || value === 'draft07' || value === '07') return 'draft-07'
  throw new Error('Invalid draft option. Use "2020-12" or "draft-07".')
}

function getSchemaDraft(schema: AnySchema, requestedDraft?: string): Draft {
  if (schema && typeof schema === 'object' && '$schema' in schema) {
    const dialect = schema.$schema
    if (typeof dialect !== 'string') throw new Error('The $schema property must be a URI string.')
    if (dialect.includes('draft-07')) return 'draft-07'
    if (dialect.includes('2020-12')) return '2020-12'
    throw new Error(`Unsupported JSON Schema dialect: ${dialect}`)
  }
  return parseDraft(requestedDraft)
}

function parseAdditionalProperties(value: string | undefined): boolean {
  if (value === undefined || value === '' || value === 'true') return true
  if (value === 'false') return false
  throw new Error('Invalid additionalProperties option. Use "true" or "false".')
}

function parseBooleanOption(value: string | undefined, name: string, defaultValue: boolean): boolean {
  if (value === undefined || value === '') return defaultValue
  if (value === 'true') return true
  if (value === 'false') return false
  throw new Error(`Invalid ${name} option. Use "true" or "false".`)
}

function isPrimitive(value: JsonValue): boolean {
  return value === null || typeof value === 'string' || typeof value === 'boolean' || typeof value === 'number'
}

function primitiveType(value: JsonValue): string {
  if (value === null) return 'null'
  if (typeof value === 'number') return 'number'
  return typeof value
}

export function run(input: string, options: Record<string, string> = {}): string {
  return generateJsonSchema(input, options)
}
