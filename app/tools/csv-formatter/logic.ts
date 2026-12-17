const MAX_INPUT_CHARS = 5 * 1024 * 1024
const MAX_OUTPUT_CHARS = 10 * 1024 * 1024
const MAX_ROWS = 100_000
const MAX_COLUMNS = 1_000
const MAX_FIELD_CHARS = 1_000_000
const COMMON_DELIMITERS = [',', ';', '\t', '|']

type CsvOptions = {
  delimiter: string
  outputDelimiter?: string
  trimWhitespace: boolean
  skipEmptyRows: boolean
}

function normalizeDelimiter(value: unknown, optionName: string, allowAuto = false) {
  if (allowAuto && (value === undefined || value === 'auto')) return 'auto'
  if (value === undefined || value === ',') return ','
  if (value === 'tab' || value === '\\t') return '\t'
  if (value === 'semicolon') return ';'
  if (typeof value !== 'string' || value.length !== 1) {
    throw new Error(`${optionName} must be one character, comma, semicolon, or tab.`)
  }
  if (value === '"' || value === '\r' || value === '\n') {
    throw new Error(`${optionName} cannot be a quote or a line break.`)
  }
  return value
}

function parseBooleanOption(value: unknown, fallback: boolean, optionName: string): boolean {
  if (value === undefined) return fallback
  if (value === true || value === 'true') return true
  if (value === false || value === 'false') return false
  throw new Error(`${optionName} must be a boolean.`)
}

function getOptions(options: Record<string, unknown>): CsvOptions {
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    throw new Error('Options must be a JSON object.')
  }
  const allowed = ['delimiter', 'outputDelimiter', 'trimWhitespace', 'skipEmptyRows']
  for (const key of Object.keys(options)) {
    if (!allowed.includes(key)) throw new Error(`Unknown option "${key}". Use only ${allowed.join(', ')}.`)
  }
  return {
    delimiter: normalizeDelimiter(options.delimiter, 'Delimiter', true),
    outputDelimiter: options.outputDelimiter === undefined ? undefined : normalizeDelimiter(options.outputDelimiter, 'Output delimiter'),
    trimWhitespace: parseBooleanOption(options.trimWhitespace, false, 'trimWhitespace'),
    skipEmptyRows: parseBooleanOption(options.skipEmptyRows, true, 'skipEmptyRows'),
  }
}

function parseCsv(source: string, delimiter: string, skipEmptyRows: boolean) {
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
    const isPhysicallyBlank = row.length === 0 && field.length === 0 && !quoteClosed
    if (!skipEmptyRows || !isPhysicallyBlank) {
      pushField()
      rows.push(row)
      if (rows.length > MAX_ROWS) {
        throw new Error(`CSV data exceeds the ${MAX_ROWS.toLocaleString()} row limit.`)
      }
    }
    row = []
    field = ''
    quoteClosed = false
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

function detectDelimiter(source: string, skipEmptyRows: boolean) {
  let best = ','
  // A candidate that produces only one column provides no evidence of a delimiter.
  let bestScore = 1
  let bestWidth = 1

  for (const candidate of COMMON_DELIMITERS) {
    try {
      const rows = parseCsv(source, candidate, skipEmptyRows)
      const widths = new Map<number, number>()
      for (const row of rows) widths.set(row.length, (widths.get(row.length) ?? 0) + 1)
      let modeWidth = 1
      let modeCount = 0
      for (const [width, count] of widths) {
        if (count > modeCount || (count === modeCount && width > modeWidth)) {
          modeWidth = width
          modeCount = count
        }
      }
      const score = modeWidth * modeCount
      if (score > bestScore || (score === bestScore && modeWidth > bestWidth)) {
        best = candidate
        bestScore = score
        bestWidth = modeWidth
      }
    } catch {
      // A candidate that cannot parse is not a valid delimiter guess.
    }
  }
  return best
}

function quoteCsvField(value: string, delimiter: string) {
  return value.length === 0 || value.includes(delimiter) || value.includes('"') || value.includes('\n') || /^\s|\s$/.test(value)
    ? `"${value.replace(/"/g, '""')}"` : value
}

export function run(input: string, options: Record<string, unknown>): string {
  if (typeof input !== 'string' || input.trim().length === 0) throw new Error('Paste data to process.')
  if (input.length > MAX_INPUT_CHARS) {
    throw new Error(`CSV input exceeds the ${(MAX_INPUT_CHARS / (1024 * 1024)).toLocaleString()} MB character limit.`)
  }

  const config = getOptions(options)
  const source = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input
  if (source.trim().length === 0) throw new Error('Paste data to process.')

  const inputDelimiter = config.delimiter === 'auto' ? detectDelimiter(source, config.skipEmptyRows) : config.delimiter
  const outputDelimiter = config.outputDelimiter ?? inputDelimiter
  const rows = parseCsv(source, inputDelimiter, config.skipEmptyRows)
  const output = rows.map(row => row.map(value => quoteCsvField(config.trimWhitespace ? value.trim() : value, outputDelimiter)).join(outputDelimiter)).join('\n')
  if (output.length > MAX_OUTPUT_CHARS) {
    throw new Error(`Formatted CSV exceeds the ${(MAX_OUTPUT_CHARS / (1024 * 1024)).toLocaleString()} MB output limit.`)
  }
  return output
}
