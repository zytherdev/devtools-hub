import * as TOML from '@iarna/toml'

const MAX_INPUT_BYTES = 1024 * 1024
const MIN_TOML_INTEGER = BigInt('-9223372036854775808')
const MAX_TOML_INTEGER = BigInt('9223372036854775807')

/** Hide string and comment contents while retaining positions and line breaks for lexical checks. */
function maskStringsAndComments(input: string): string {
  const chars = input.split('')
  const mask = (index: number) => {
    if (chars[index] !== '\n' && chars[index] !== '\r') chars[index] = ' '
  }

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i]

    if (char === '#') {
      while (i < input.length && input[i] !== '\n' && input[i] !== '\r') {
        mask(i)
        i += 1
      }
      continue
    }

    if (char !== '"' && char !== "'") continue

    const quote = char
    const multiline = input.startsWith(quote.repeat(3), i)
    const delimiterLength = multiline ? 3 : 1
    for (let offset = 0; offset < delimiterLength; offset += 1) mask(i + offset)

    let cursor = i + delimiterLength
    while (cursor < input.length) {
      if (quote === '"' && input[cursor] === '\\') {
        mask(cursor)
        if (cursor + 1 < input.length) mask(cursor + 1)
        cursor += 2
        continue
      }

      if (multiline && input.startsWith(quote.repeat(3), cursor)) {
        let end = cursor + 3
        while (end < input.length && input[end] === quote) end += 1
        for (let offset = cursor; offset < end; offset += 1) mask(offset)
        cursor = end
        break
      }

      if (!multiline && input[cursor] === quote) {
        mask(cursor)
        cursor += 1
        break
      }

      mask(cursor)
      cursor += 1
    }

    i = cursor - 1
  }

  return chars.join('')
}

interface TomlComment {
  line: number
  column: number
  text: string
  inline: boolean
}

interface TomlStatement {
  kind: 'header' | 'key'
  table: string
  key: string
  line: number
  endLine: number
}

function collectComments(input: string): TomlComment[] {
  const comments: TomlComment[] = []
  let quote = ''
  let multiline = false
  let escaped = false
  let line = 0
  let lineStart = 0

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index]
    if (char === '\n') {
      line += 1
      lineStart = index + 1
      escaped = false
      continue
    }
    if (char === '\r') continue

    if (quote) {
      if (quote === '"' && !multiline && escaped) {
        escaped = false
        continue
      }
      if (quote === '"' && char === '\\' && !escaped) {
        escaped = true
        continue
      }
      if (char === quote) {
        if (multiline && input.startsWith(quote.repeat(3), index)) {
          quote = ''
          multiline = false
          index += 2
        } else if (!multiline) {
          quote = ''
        }
      }
      continue
    }

    if (char === '#') {
      let end = index
      while (end < input.length && input[end] !== '\n' && input[end] !== '\r') end += 1
      const prefix = input.slice(lineStart, index)
      comments.push({ line, column: index - lineStart, text: input.slice(index, end), inline: prefix.trim().length > 0 })
      index = end - 1
      continue
    }

    if (char === '"' || char === "'") {
      quote = char
      multiline = input.startsWith(char.repeat(3), index)
      if (multiline) index += 2
    }
  }

  return comments
}

function normalizeKey(text: string): string {
  let result = ''
  let quote = ''
  let escaped = false
  for (const char of text.trim()) {
    if (quote) {
      result += char
      if (quote === '"' && char === '\\' && !escaped) {
        escaped = true
        continue
      }
      if (char === quote && !escaped) quote = ''
      escaped = false
      continue
    }
    if (char === '"' || char === "'") {
      quote = char
      result += char
    } else if (!/\s/.test(char)) {
      result += char
    }
  }
  return result
}

function statementIdentity(statement: TomlStatement): string {
  return `${statement.kind}\u0000${statement.table}\u0000${statement.key}`
}

/** Find top-level key and table lines, including assignments whose values span multiple lines. */
function findStatements(input: string): TomlStatement[] {
  const rawLines = input.split(/\r?\n/)
  const maskedLines = maskStringsAndComments(input).split(/\r?\n/)
  const commentsByLine = new Map(collectComments(input).map(comment => [comment.line, comment]))
  const statements: TomlStatement[] = []
  let table = ''
  let depth = 0
  let active: TomlStatement | undefined

  for (let line = 0; line < rawLines.length; line += 1) {
    const raw = rawLines[line]
    const masked = maskedLines[line] ?? ''
    const trimmed = masked.trim()
    let statement: TomlStatement | undefined

    if (depth === 0 && trimmed.startsWith('[') && !trimmed.includes('=')) {
      const inlineComment = commentsByLine.get(line)
      const header = raw.slice(0, inlineComment?.column ?? raw.length).trim()
      table = normalizeKey(header)
      statement = { kind: 'header', table, key: '', line, endLine: line }
    } else if (depth === 0) {
      const equals = masked.indexOf('=')
      if (equals >= 0 && raw.slice(0, equals).trim()) {
        statement = {
          kind: 'key',
          table,
          key: normalizeKey(raw.slice(0, equals)),
          line,
          endLine: line,
        }
      }
    }

    if (statement) {
      if (active) active.endLine = line - 1
      statements.push(statement)
      active = statement.kind === 'key' ? statement : undefined
    }

    for (const char of masked) {
      if (char === '[' || char === '{') depth += 1
      else if (char === ']' || char === '}') depth = Math.max(0, depth - 1)
    }
    if (active && depth === 0) active.endLine = line
  }

  return statements
}

function preserveComments(source: string, formatted: string): string {
  const comments = collectComments(source)
  if (!comments.length) return formatted

  const sourceStatements = findStatements(source)
  const outputStatements = findStatements(formatted)
  const attached = new Map<string, string[]>()
  const trailing: string[] = []

  for (const comment of comments) {
    let target: TomlStatement | undefined
    if (comment.inline) {
      target = sourceStatements.find(statement => statement.line === comment.line)
    }
    if (!target) {
      target = sourceStatements.find(statement => statement.kind === 'key' && statement.line <= comment.line && statement.endLine >= comment.line)
    }
    if (!target) target = sourceStatements.find(statement => statement.line > comment.line)
    if (!target) {
      trailing.push(comment.text)
      continue
    }
    const identity = statementIdentity(target)
    attached.set(identity, [...(attached.get(identity) ?? []), comment.text])
  }

  const outputLines = formatted.split('\n')
  const insertions = new Map<number, string[]>()
  const unmatched: string[] = []
  for (const statement of outputStatements) {
    const commentsForStatement = attached.get(statementIdentity(statement))
    if (commentsForStatement?.length) insertions.set(statement.line, commentsForStatement)
  }
  for (const [identity, lines] of attached) {
    if (!outputStatements.some(statement => statementIdentity(statement) === identity)) unmatched.push(...lines)
  }

  const result: string[] = []
  for (let line = 0; line < outputLines.length; line += 1) {
    result.push(...(insertions.get(line) ?? []), outputLines[line])
  }
  result.push(...unmatched, ...trailing)
  return result.join('\n')
}

function rejectLossyValues(input: string): void {
  const masked = maskStringsAndComments(input)
  // Table names can be numeric bare keys; do not interpret their contents as values.
  const valuesOnly = masked.replace(/^[ \t]*\[{1,2}[^\r\n]*?\]{1,2}[ \t]*$/gm, line => line.replace(/[^\r\n]/g, ' '))

  const integerPattern = /(^|[=,{\[]\s*)([+-]?(?:0[xX][0-9A-Fa-f](?:_?[0-9A-Fa-f])*|0[oO][0-7](?:_?[0-7])*|0[bB][01](?:_?[01])*|[0-9](?:_?[0-9])*))(?=\s*(?:[,}\]#\r\n]|$))/gm
  for (const match of valuesOnly.matchAll(integerPattern)) {
    const literal = match[2].replaceAll('_', '')
    // Signed non-decimal forms are invalid TOML; leave their diagnostic to the TOML parser.
    if (/^[+-]0[xob]/i.test(literal)) continue

    let value: bigint
    try {
      value = BigInt(literal)
    } catch {
      continue
    }

    if (value < MIN_TOML_INTEGER || value > MAX_TOML_INTEGER) {
      throw new Error('TOML integers must fit the signed 64-bit range; refusing to format this value because the parser would wrap it.')
    }
  }

  const fractionalSecondsPattern = /\d{2}:\d{2}:\d{2}\.(\d+)(?=[Zz]|[+-]\d{2}:\d{2}|\s|,|\]|\}|$)/g
  for (const match of valuesOnly.matchAll(fractionalSecondsPattern)) {
    if (match[1].length > 3) {
      throw new Error('This formatter cannot preserve TOML fractional seconds beyond milliseconds; reduce the precision before formatting.')
    }
  }
}

export function run(input: string, _options: Record<string, string>): string {
  void _options
  if (!input.trim()) throw new Error('Paste data to process.')
  if (new TextEncoder().encode(input).byteLength > MAX_INPUT_BYTES) {
    throw new Error('Input exceeds the 1 MiB limit. Shorten the TOML document and try again.')
  }

  rejectLossyValues(input)
  const formatted = TOML.stringify(TOML.parse(input) as TOML.JsonMap)
  return preserveComments(input, formatted)
}
