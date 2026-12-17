type Token = {
  kind: 'tag' | 'text'
  raw: string
  name?: string
  closing?: boolean
  selfClosing?: boolean
}

const MAX_INPUT_LENGTH = 250_000
const MAX_OUTPUT_LENGTH = 4_000_000
const MAX_NESTING_DEPTH = 100

const voidTags = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta',
  'param', 'source', 'track', 'wbr', 'declaration',
])

const blockTags = new Set([
  'address', 'article', 'aside', 'blockquote', 'body', 'caption', 'dd', 'details',
  'dialog', 'div', 'dl', 'dt', 'fieldset', 'figcaption', 'figure', 'footer',
  'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'head', 'header', 'hr', 'html',
  'legend', 'li', 'main', 'menu', 'nav', 'ol', 'p', 'pre', 'section', 'table',
  'tbody', 'td', 'tfoot', 'th', 'thead', 'tr', 'ul', 'script', 'style', 'declaration',
])

const preservedTextTags = new Set(['pre', 'script', 'style', 'textarea', 'title'])

function findTagEnd(source: string, start: number): number {
  let quote = ''
  for (let index = start + 1; index < source.length; index++) {
    const char = source[index]
    if (quote) {
      if (char === quote) quote = ''
    } else if (char === '"' || char === "'") {
      quote = char
    } else if (char === '>') {
      return index + 1
    }
  }
  return source.length
}

function tokenize(source: string): Token[] {
  const tokens: Token[] = []
  let index = 0
  let rawTextTag: string | undefined

  while (index < source.length) {
    if (rawTextTag) {
      const closePattern = new RegExp(`<\\/${rawTextTag}\\s*>`, 'ig')
      closePattern.lastIndex = index
      const close = closePattern.exec(source)
      const end = close?.index ?? source.length
      if (end > index) tokens.push({ kind: 'text', raw: source.slice(index, end) })
      index = end
      rawTextTag = undefined
      if (index >= source.length) break
    }

    if (source.startsWith('<!--', index)) {
      const close = source.indexOf('-->', index + 4)
      const end = close === -1 ? source.length : close + 3
      tokens.push({ kind: 'tag', raw: source.slice(index, end), name: 'comment' })
      index = end
      continue
    }

    const rest = source.slice(index)
    const tagStart = /^<\/?[a-z][\w:-]*(?=[\s/>])/i.test(rest)
      || /^<!|^<\?/.test(rest)
    if (!tagStart) {
      const nextTag = source.indexOf('<', index + 1)
      const end = nextTag === -1 ? source.length : nextTag
      tokens.push({ kind: 'text', raw: source.slice(index, end) })
      index = end
      continue
    }

    const end = findTagEnd(source, index)
    const raw = source.slice(index, end)
    const tagMatch = raw.match(/^<\/?([a-z][\w:-]*)/i)
    const name = tagMatch?.[1]?.toLowerCase()
    const closing = /^<\//.test(raw)
    const selfClosing = /\/\s*>$/.test(raw)
    tokens.push({ kind: 'tag', raw, name: name ?? (/^<!|^<\?/.test(raw) ? 'declaration' : undefined), closing, selfClosing })
    index = end

    if (name && !closing && !selfClosing && (name === 'script' || name === 'style' || name === 'textarea' || name === 'title')) {
      rawTextTag = name
    }
  }

  return tokens
}

function isLayoutWhitespace(token: Token | undefined): boolean {
  return Boolean(token && token.kind === 'text' && /^\s*$/.test(token.raw))
}

type Indentation = '2' | '4' | 'tab'

function getIndentation(options: Record<string, string>): string {
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    throw new Error('HTML formatting options must be an object.')
  }
  for (const key of Object.keys(options)) {
    if (key !== 'indentation') throw new Error(`Unknown HTML formatting option: ${key}.`)
  }
  const indentation = (options.indentation ?? '2') as Indentation
  if (!['2', '4', 'tab'].includes(indentation)) {
    throw new Error('Indentation must be 2 spaces, 4 spaces, or a tab.')
  }
  return indentation === 'tab' ? '\t' : ' '.repeat(Number(indentation))
}

function beautifyMarkup(source: string, indentation: string): string {
  const tokens = tokenize(source)
  const stack: string[] = []
  const output: string[] = []
  let outputLength = 0
  let previousToken: Token | undefined

  const append = (value: string) => {
    outputLength += value.length
    if (outputLength > MAX_OUTPUT_LENGTH) {
      throw new Error(`Formatted output exceeds the ${MAX_OUTPUT_LENGTH.toLocaleString()} character limit.`)
    }
    output.push(value)
  }

  const indent = (depth: number) => indentation.repeat(depth)
  const inPreservedText = () => stack.some((tag) => preservedTextTags.has(tag))

  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index]
    const next = tokens[index + 1]
    const preserve = inPreservedText()

    if (token.kind === 'text') {
      if (!preserve && isLayoutWhitespace(token)) {
        const parentIsBlock = !stack.length || blockTags.has(stack[stack.length - 1])
        const betweenBlocks = previousToken?.kind === 'tag'
          && next?.kind === 'tag'
          && Boolean(previousToken.name && blockTags.has(previousToken.name))
          && Boolean(next.name && blockTags.has(next.name))
        const onlyAtDocumentEdge = !previousToken || !next
        if (parentIsBlock && (betweenBlocks || onlyAtDocumentEdge)) continue
      }
      append(token.raw)
      previousToken = token
      continue
    }

    if (preserve || !token.name || !blockTags.has(token.name)) {
      append(token.raw)
      previousToken = token
      if (token.name && token.closing) {
        const matchingIndex = stack.lastIndexOf(token.name)
        if (matchingIndex !== -1) stack.splice(matchingIndex)
      } else if (token.name && !token.closing && !token.selfClosing && !voidTags.has(token.name)) {
        if (stack.length >= MAX_NESTING_DEPTH) {
          throw new Error(`HTML nesting exceeds the ${MAX_NESTING_DEPTH} level limit.`)
        }
        stack.push(token.name)
      }
      continue
    }

    if (token.closing) {
      const matchingIndex = stack.lastIndexOf(token.name)
      if (matchingIndex !== -1) stack.splice(matchingIndex)
      if (previousToken?.kind === 'tag' && previousToken.name && blockTags.has(previousToken.name)) {
        append(`\n${indent(stack.length)}`)
      }
      append(token.raw)
    } else {
      if (previousToken?.kind === 'tag' && previousToken.name && blockTags.has(previousToken.name)) {
        append(`\n${indent(stack.length)}`)
      }
      append(token.raw)
      if (!token.selfClosing && !voidTags.has(token.name)) {
        if (stack.length >= MAX_NESTING_DEPTH) {
          throw new Error(`HTML nesting exceeds the ${MAX_NESTING_DEPTH} level limit.`)
        }
        stack.push(token.name)
      }
    }
    previousToken = token
  }

  return output.join('').trim()
}

export function run(input: string, options: Record<string, string> = {}): string {
  if (!input.trim()) throw new Error('Paste HTML markup to format.')
  if (input.length > MAX_INPUT_LENGTH) {
    throw new Error(`HTML input exceeds the ${MAX_INPUT_LENGTH.toLocaleString()} character limit.`)
  }
  return beautifyMarkup(input, getIndentation(options))
}
