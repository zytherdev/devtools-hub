const MAX_INPUT_CHARS = 5 * 1024 * 1024
const MAX_OUTPUT_CHARS = 10 * 1024 * 1024
const MAX_ROWS = 100_000
const MAX_COLUMNS = 1_000
const MAX_FIELD_CHARS = 1_000_000

function getDelimiter(options: Record<string, string>) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    throw new Error('Options must be a JSON object.')
  }
  for (const key of Object.keys(options)) {
    if (key !== 'delimiter') throw new Error(`Unknown option "${key}". Use only the delimiter option.`)
  }

  const option = options.delimiter
  if (option === undefined || option === ',') return ','
  if (option === 'tab' || option === '\\t') return '\t'
  if (option === 'semicolon') return ';'
  if (typeof option !== 'string' || option.length !== 1) {
    throw new Error('Delimiter must be one character, comma, semicolon, or tab.')
  }
  if (option === '"' || option === '\r' || option === '\n') {
    throw new Error('Delimiter cannot be a quote or a line break.')
  }
  return option
}

function parseCsv(source: string, delimiter: string) {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  let quoteClosed = false

  const append = (value: string) => {
    field += value
    if (field.length > MAX_FIELD_CHARS) {
      throw new Error(`A CSV field exceeds the ${MAX_FIELD_CHARS.toLocaleString()} character limit.`)
    }
  }
  const pushField = () => {
    if (row.length >= MAX_COLUMNS) {
      throw new Error(`A CSV row exceeds the ${MAX_COLUMNS.toLocaleString()} column limit.`)
    }
    row.push(field)
    field = ''
    quoteClosed = false
  }
  const pushRow = () => {
    pushField()
    rows.push(row)
    if (rows.length > MAX_ROWS) {
      throw new Error(`CSV data exceeds the ${MAX_ROWS.toLocaleString()} row limit.`)
    }
    row = []
  }

  for (let i = 0; i < source.length; i++) {
    const char = source[i]
    if (inQuotes) {
      if (char === '"' && source[i + 1] === '"') {
        append('"')
        i++
      } else if (char === '"') {
        inQuotes = false
        quoteClosed = true
      } else if (char === '\r') {
        append('\n')
        if (source[i + 1] === '\n') i++
      } else {
        append(char)
      }
      continue
    }

    if (quoteClosed) {
      if (char === delimiter) pushField()
      else if (char === '\r' || char === '\n') {
        pushRow()
        if (char === '\r' && source[i + 1] === '\n') i++
      } else {
        throw new Error('Unexpected character after a closing quote. Add a delimiter or line break after the quoted field.')
      }
      continue
    }

    if (char === '"') {
      if (field.length !== 0) throw new Error('A quoted field must start with a quote at the beginning of the field.')
      inQuotes = true
    } else if (char === delimiter) {
      pushField()
    } else if (char === '\r' || char === '\n') {
      pushRow()
      if (char === '\r' && source[i + 1] === '\n') i++
    } else {
      append(char)
    }
  }

  if (inQuotes) throw new Error('CSV contains an unterminated quoted field.')
  if (field.length > 0 || row.length > 0 || quoteClosed) pushRow()
  return rows
}

function quoteCsvField(value: string, delimiter: string) {
  return value.length === 0 || value.includes(delimiter) || value.includes('"') || value.includes('\n') || /^\s|\s$/.test(value)
    ? `"${value.replace(/"/g, '""')}"` : value
}

export function run(input: string, options: Record<string, string>): string {
  if (typeof input !== 'string' || input.trim().length === 0) throw new Error('Paste data to process.')
  if (input.length > MAX_INPUT_CHARS) {
    throw new Error(`CSV input exceeds the ${(MAX_INPUT_CHARS / (1024 * 1024)).toLocaleString()} MB character limit.`)
  }

  const delimiter = getDelimiter(options)
  const source = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input
  if (source.trim().length === 0) throw new Error('Paste data to process.')

  const rows = parseCsv(source, delimiter)
  const output = rows.map(row => row.map(value => quoteCsvField(value, delimiter)).join(delimiter)).join('\n')
  if (output.length > MAX_OUTPUT_CHARS) {
    throw new Error(`Formatted CSV exceeds the ${(MAX_OUTPUT_CHARS / (1024 * 1024)).toLocaleString()} MB output limit.`)
  }
  return output
}
