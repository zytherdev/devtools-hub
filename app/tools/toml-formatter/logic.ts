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
  return TOML.stringify(TOML.parse(input) as TOML.JsonMap)
}
