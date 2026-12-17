type XmlNode = {
  type: 'element' | 'raw'
  token: string
  children?: XmlNode[]
  close?: string
  selfClosing?: boolean
}

const MAX_INPUT_LENGTH = 1_000_000
const PARSER_ERROR_NAMESPACE = 'http://www.mozilla.org/newlayout/xml/parsererror.xml'
const XML_SPACE_PRESERVE = /(?:^|\s)xml:space\s*=\s*(['"])preserve\1(?:[\s/>]|$)/
const XML_SPACE_DEFAULT = /(?:^|\s)xml:space\s*=\s*(['"])default\1(?:[\s/>]|$)/

function readMarkupEnd(source: string, start: number) {
  let quote = ''
  let subsetDepth = 0
  for (let index = start + 1; index < source.length; index++) {
    const char = source[index]
    if (quote) {
      if (char === quote) quote = ''
      continue
    }
    if (char === '"' || char === "'") {
      quote = char
      continue
    }
    if (char === '[') subsetDepth++
    else if (char === ']' && subsetDepth > 0) subsetDepth--
    else if (char === '>' && subsetDepth === 0) return index + 1
  }
  return source.length
}

function tokenize(source: string) {
  const tokens: string[] = []
  let cursor = 0
  while (cursor < source.length) {
    const opening = source.indexOf('<', cursor)
    if (opening < 0) {
      tokens.push(source.slice(cursor))
      break
    }
    if (opening > cursor) tokens.push(source.slice(cursor, opening))

    let end: number
    if (source.startsWith('<!--', opening)) {
      const close = source.indexOf('-->', opening + 4)
      end = close < 0 ? source.length : close + 3
    } else if (source.startsWith('<![CDATA[', opening)) {
      const close = source.indexOf(']]>', opening + 9)
      end = close < 0 ? source.length : close + 3
    } else if (source.startsWith('<?', opening)) {
      const close = source.indexOf('?>', opening + 2)
      end = close < 0 ? source.length : close + 2
    } else {
      end = readMarkupEnd(source, opening)
    }
    tokens.push(source.slice(opening, end))
    cursor = end
  }
  return tokens
}

function buildTree(tokens: string[]) {
  const roots: XmlNode[] = []
  const stack: XmlNode[] = []
  const childrenOf = () => stack.length ? stack[stack.length - 1].children! : roots

  for (const token of tokens) {
    if (/^<\//.test(token)) {
      const parent = stack.pop()
      if (parent) parent.close = token
      else childrenOf().push({ type: 'raw', token })
      continue
    }
    // The browser has already validated XML names; here only the markup boundary matters.
    const opening = token.match(/^<([^\s/>]+)(?=[\s/>])/)
    if (!opening || token.startsWith('<!') || token.startsWith('<?')) {
      childrenOf().push({ type: 'raw', token })
      continue
    }
    const selfClosing = /\/\s*>$/.test(token)
    const node: XmlNode = { type: 'element', token, children: [], selfClosing }
    childrenOf().push(node)
    if (!selfClosing) stack.push(node)
  }
  return roots
}

function original(node: XmlNode): string {
  if (node.type === 'raw') return node.token
  return node.token + (node.children ?? []).map(original).join('') + (node.close ?? '')
}

function indent(depth: number, indentSize: number) {
  return ' '.repeat(depth * indentSize)
}

function renderElement(node: XmlNode, depth: number, inheritedPreserve: boolean, indentSize: number): string {
  if (node.selfClosing) return node.token
  const children = node.children ?? []
  const preserve = XML_SPACE_DEFAULT.test(node.token)
    ? false
    : XML_SPACE_PRESERVE.test(node.token) || inheritedPreserve
  const hasSignificantText = children.some(child => child.type === 'raw' && (
    child.token.startsWith('<![CDATA[') || (!child.token.startsWith('<') && child.token.trim() !== '')
  ))
  const hasStructuralChildren = children.some(child => child.type === 'element' || (
    child.type === 'raw' && child.token.startsWith('<')
  ))

  // Do not inject indentation into mixed content or whitespace-only text nodes:
  // those spaces are data, and XML has no schema-independent way to call them ignorable.
  if (preserve || hasSignificantText || !hasStructuralChildren) return original(node)

  const rendered = children
    .filter(child => child.type !== 'raw' || child.token.startsWith('<') || child.token.trim() !== '')
    .map(child => child.type === 'element'
      ? `${indent(depth + 1, indentSize)}${renderElement(child, depth + 1, preserve, indentSize)}`
      : `${indent(depth + 1, indentSize)}${child.token}`)
  if (rendered.length === 0) return node.token + (node.close ?? '')
  return `${node.token}\n${rendered.join('\n')}\n${indent(depth, indentSize)}${node.close ?? ''}`
}

function formatMarkup(source: string, indentSize: number) {
  const roots = buildTree(tokenize(source))
  const meaningful = roots.filter(node => node.type !== 'raw' || node.token.startsWith('<') || node.token.trim() !== '')
  return meaningful.map(node => node.type === 'element'
    ? renderElement(node, 0, false, indentSize)
    : node.token).join('\n')
}

function formatXml(source: string, indentSize: number) {
  if (typeof DOMParser === 'undefined') {
    throw new Error('XML formatting requires a browser with DOMParser support.')
  }
  const doc = new DOMParser().parseFromString(source, 'application/xml')
  const root = doc.documentElement
  if (root?.localName?.toLowerCase() === 'parsererror' && root.namespaceURI === PARSER_ERROR_NAMESPACE) {
    throw new Error(root.textContent?.replace(/\s+/g, ' ').trim() || 'Invalid XML document')
  }
  return formatMarkup(source, indentSize)
}

export function run(input: string, options: Record<string, string>): string {
  if (typeof input !== 'string' || !input.trim()) throw new Error('Paste XML data to format.')
  if (input.length > MAX_INPUT_LENGTH) {
    throw new Error(`XML input exceeds the ${MAX_INPUT_LENGTH.toLocaleString()}-character limit.`)
  }
  for (const key of Object.keys(options ?? {})) {
    if (key !== 'indentSize') throw new Error(`Unknown option: ${key}.`)
  }
  const indentOption = options?.indentSize ?? '2'
  if (!['1', '2', '3', '4', '6', '8'].includes(indentOption)) {
    throw new Error('Indent size must be 1, 2, 3, 4, 6, or 8 spaces.')
  }
  return formatXml(input, Number(indentOption))
}
