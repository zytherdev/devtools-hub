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

function countNode(depth: number, budget: { nodes: number }) {
  budget.nodes += 1
  if (budget.nodes > MAX_NODES) throw new Error(`Input exceeds the maximum of ${MAX_NODES.toLocaleString()} JSON values.`)
  if (depth > MAX_DEPTH) throw new Error(`Input exceeds the maximum nesting depth of ${MAX_DEPTH}.`)
}

function scalarValue(value: unknown, context: string): string {
  if (value !== null && typeof value === 'object') {
    throw new Error(`${context} must be a scalar JSON value (string, number, boolean, or null).`)
  }
  if (typeof value === 'number' && (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value)))) {
    throw new Error('JSON number is outside JavaScript’s supported finite or safe-integer range; use a string when exact numeric text is required.')
  }
  return value === null ? '' : String(value)
}

function jsonValueToXml(value: unknown, name: string, depth: number, budget: { nodes: number }): string {
  countNode(depth, budget)
  assertXmlName(name, 'Element name')
  if (Array.isArray(value)) return value.map(item => jsonValueToXml(item, name, depth + 1, budget)).join('')
  if (value !== null && typeof value === 'object') {
    const attributes: string[] = []
    const content: string[] = []

    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      if (key === '#text') {
        countNode(depth + 1, budget)
        content.push(escapeXml(scalarValue(child, 'The #text value')))
      } else if (key.startsWith('-')) {
        countNode(depth + 1, budget)
        const attributeName = key.slice(1)
        assertXmlName(attributeName, 'Attribute name')
        attributes.push(`${attributeName}="${escapeXml(scalarValue(child, `Attribute "${key}"`))}"`)
      } else {
        content.push(jsonValueToXml(child, key, depth + 1, budget))
      }
    }

    const attributeText = attributes.length ? ` ${attributes.join(' ')}` : ''
    return `<${name}${attributeText}>${content.join('')}</${name}>`
  }
  return `<${name}>${escapeXml(scalarValue(value, 'Element text'))}</${name}>`
}

export function run(input: string, options: Record<string, string>): string {
  if (!input.trim()) throw new Error('Paste data to process.')
  if (input.length > MAX_INPUT_CHARS) throw new Error(`Input exceeds the maximum size of ${MAX_INPUT_CHARS.toLocaleString()} characters.`)

  const value: unknown = JSON.parse(input)
  const root = options.rootName || 'root'
  assertXmlName(root, 'Root element')

  const budget = { nodes: 0 }
  const content = value !== null && typeof value === 'object' && !Array.isArray(value)
    ? jsonValueToXml(value, root, 1, budget)
    : `<${root}>${jsonValueToXml(value, 'item', 1, budget)}</${root}>`
  const output = `<?xml version="1.0" encoding="UTF-8"?>\n${content}`
  if (output.length > MAX_OUTPUT_CHARS) throw new Error(`Generated XML exceeds the maximum output size of ${MAX_OUTPUT_CHARS.toLocaleString()} characters.`)
  return output
}
