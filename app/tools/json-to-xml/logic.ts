const MAX_INPUT_CHARS = 1_048_576
const MAX_OUTPUT_CHARS = 4_194_304
const MAX_DEPTH = 100
const MAX_NODES = 100_000

// Deliberately support a conservative ASCII subset of XML names. Colons are
// excluded because this converter does not create namespace declarations.
const XML_NAME_PATTERN = /^[A-Za-z_][A-Za-z0-9._-]*$/

function assertXmlCharacters(value: string) {
  for (const character of value) {
    const codePoint = character.codePointAt(0)!
    const valid = codePoint === 0x9 || codePoint === 0xa || codePoint === 0xd
      || (codePoint >= 0x20 && codePoint <= 0xd7ff)
      || (codePoint >= 0xe000 && codePoint <= 0xfffd)
      || (codePoint >= 0x10000 && codePoint <= 0x10ffff)
    if (!valid) throw new Error('Input contains a character that is not allowed in XML 1.0.')
  }
}

function escapeXml(value: string) {
  assertXmlCharacters(value)
  return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]!)
}

function assertXmlName(name: string, context: string) {
  const match = XML_NAME_PATTERN.exec(name)
  if (!match || match[0].length !== name.length) {
    throw new Error(`${context} must use a supported XML name: start with a letter or underscore, then use only letters, numbers, periods, underscores, or hyphens. Namespaces are not supported.`)
  }
}

function jsonValueToXml(value: unknown, name: string, depth: number, budget: { nodes: number }): string {
  budget.nodes += 1
  if (budget.nodes > MAX_NODES) throw new Error(`Input exceeds the maximum of ${MAX_NODES.toLocaleString()} JSON values.`)
  if (depth > MAX_DEPTH) throw new Error(`Input exceeds the maximum nesting depth of ${MAX_DEPTH}.`)

  assertXmlName(name, 'Element name')
  if (Array.isArray(value)) return value.map(item => jsonValueToXml(item, name, depth + 1, budget)).join('')
  if (value !== null && typeof value === 'object') {
    const children = Object.entries(value as Record<string, unknown>)
      .map(([key, child]) => jsonValueToXml(child, key, depth + 1, budget)).join('')
    return `<${name}>${children}</${name}>`
  }
  if (typeof value === 'number' && (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value)))) {
    throw new Error('JSON number is outside JavaScript’s supported finite or safe-integer range; use a string when exact numeric text is required.')
  }
  return `<${name}>${escapeXml(value === null ? '' : String(value))}</${name}>`
}

export function run(input: string, options: Record<string, string>): string {
  if (!input.trim()) throw new Error('Paste data to process.')
  if (input.length > MAX_INPUT_CHARS) throw new Error(`Input exceeds the maximum size of ${MAX_INPUT_CHARS.toLocaleString()} characters.`)

  const value: unknown = JSON.parse(input)
  const root = options.rootName || 'root'
  assertXmlName(root, 'Root element')

  const budget = { nodes: 0 }
  const wrapped = value !== null && typeof value === 'object' && !Array.isArray(value)
    ? Object.entries(value as Record<string, unknown>)
      .map(([key, item]) => jsonValueToXml(item, key, 1, budget)).join('')
    : jsonValueToXml(value, 'item', 1, budget)
  const output = `<?xml version="1.0" encoding="UTF-8"?>\n<${root}>${wrapped}</${root}>`
  if (output.length > MAX_OUTPUT_CHARS) throw new Error(`Generated XML exceeds the maximum output size of ${MAX_OUTPUT_CHARS.toLocaleString()} characters.`)
  return output
}
