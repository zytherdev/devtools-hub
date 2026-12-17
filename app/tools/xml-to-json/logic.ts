const MAX_INPUT_LENGTH = 1_000_000
const MAX_OUTPUT_LENGTH = 5_000_000
const MAX_NODE_COUNT = 100_000
const MAX_NESTING_DEPTH = 256
const XML_PARSER_ERROR_NAMESPACE = 'http://www.mozilla.org/newlayout/xml/parsererror.xml'

function xmlNodeToValue(element: Element, depth: number, nodeCount: { value: number }, inheritedPreserveWhitespace = false): unknown {
  if (depth > MAX_NESTING_DEPTH) {
    throw new Error(`XML nesting is too deep (maximum ${MAX_NESTING_DEPTH} levels).`)
  }
  nodeCount.value += 1
  if (nodeCount.value > MAX_NODE_COUNT) {
    throw new Error(`XML contains too many elements (maximum ${MAX_NODE_COUNT}).`)
  }

  // Preserve legal XML names such as "__proto__" as data, not object behavior.
  const result: Record<string, unknown> = Object.create(null) as Record<string, unknown>
  const spaceMode = element.getAttribute('xml:space')
  const preserveWhitespace = spaceMode === 'preserve' || (spaceMode !== 'default' && inheritedPreserveWhitespace)
  for (const attribute of Array.from(element.attributes)) {
    result[`@${attribute.name}`] = attribute.value
  }
  const children = Array.from(element.children)
  const rawText = Array.from(element.childNodes)
    .filter(node => node.nodeType === Node.TEXT_NODE || node.nodeType === Node.CDATA_SECTION_NODE)
    .map(node => node.textContent ?? '')
    .join('')
  const text = children.length && !preserveWhitespace && !rawText.trim() ? '' : rawText
  for (const child of children) {
    const value = xmlNodeToValue(child, depth + 1, nodeCount, preserveWhitespace)
    if (Object.prototype.hasOwnProperty.call(result, child.tagName)) {
      const previous = result[child.tagName]
      result[child.tagName] = Array.isArray(previous) ? [...previous, value] : [previous, value]
    } else {
      result[child.tagName] = value
    }
  }
  if (!children.length && Object.keys(result).length === 0) return text
  if (text) result['#text'] = text
  return result
}

function parseXml(source: string): Document {
  if (typeof DOMParser === 'undefined') {
    throw new Error('XML parsing is unavailable in this environment. Open this tool in a modern browser.')
  }
  const document = new DOMParser().parseFromString(source, 'application/xml')
  const root = document.documentElement
  // Parser-error markup is browser-specific; checking any matching element
  // would reject valid user XML whose root is actually named "parsererror".
  if (root?.localName === 'parsererror' && root.namespaceURI === XML_PARSER_ERROR_NAMESPACE) {
    const detail = root.textContent?.replace(/\s+/g, ' ').trim().slice(0, 300)
    throw new Error(detail || 'Invalid XML document.')
  }
  if (!root || root.nodeType !== Node.ELEMENT_NODE) {
    throw new Error('The XML document must contain a root element.')
  }
  return document
}

function xmlToJson(source: string): string {
  // DTDs are unnecessary here and can enable entity expansion. Ignore comments
  // and CDATA so text containing the same token is not mistaken for a declaration.
  const markupOnly = source.replace(/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>/g, '')
  if (/<!\s*DOCTYPE\b/i.test(markupOnly)) {
    throw new Error('DOCTYPE declarations are not supported for safety. Remove the declaration and try again.')
  }

  const document = parseXml(source)
  const root = document.documentElement
  const converted = { [root.tagName]: xmlNodeToValue(root, 1, { value: 0 }) }
  const output = JSON.stringify(converted, null, 2)
  if (output.length > MAX_OUTPUT_LENGTH) {
    throw new Error(`Converted JSON is too large (maximum ${MAX_OUTPUT_LENGTH.toLocaleString()} characters).`)
  }
  return output
}

export function run(input: string, options: Record<string, string>): string {
  void options
  if (!input.trim()) throw new Error('Paste XML data to process.')
  if (input.length > MAX_INPUT_LENGTH) {
    throw new Error(`XML input is too large (maximum ${MAX_INPUT_LENGTH.toLocaleString()} characters).`)
  }
  return xmlToJson(input)
}
