export type ToolOptions = Record<string, string>

const MAX_INPUT_LENGTH = 4096
const MAX_LABEL_CODE_POINTS = 3

function escapeXmlText(value: string) {
  return value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[character]!)
}

function isXml10Character(character: string) {
  const codePoint = character.codePointAt(0)!
  return codePoint === 0x9 || codePoint === 0xa || codePoint === 0xd ||
    (codePoint >= 0x20 && codePoint <= 0xd7ff) ||
    (codePoint >= 0xe000 && codePoint <= 0xfffd) ||
    (codePoint >= 0x10000 && codePoint <= 0x10ffff)
}

function isHexColor(value: string | undefined) {
  return Boolean(value && /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value))
}

export function run(input: string, options: Record<string, string>): string {
  if (typeof input !== 'string') throw new TypeError('Favicon text must be a string.')
  if (input.length > MAX_INPUT_LENGTH) {
    throw new Error(`Favicon text must be ${MAX_INPUT_LENGTH} characters or fewer.`)
  }

  // XML 1.0 forbids several control characters and unpaired UTF-16 surrogates.
  // Drop them before truncation so they cannot make the downloaded SVG malformed.
  const safeInput = Array.from(input).filter(isXml10Character).join('').trim()
  const label = Array.from(safeInput).slice(0, MAX_LABEL_CODE_POINTS).join('') || 'D'
  const foreground = isHexColor(options.foreground) ? options.foreground : '#ffffff'
  const background = isHexColor(options.background) ? options.background : '#347a58'
  const shape = options.shape === 'circle'
    ? `<circle cx="128" cy="128" r="120" fill="${background}"/>`
    : `<rect width="256" height="256" rx="48" fill="${background}"/>`
  const fontSize = Array.from(label).length === 1 ? 128 : Array.from(label).length === 2 ? 96 : 68

  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-labelledby="favicon-title"><title id="favicon-title">${escapeXmlText(label)} favicon</title>${shape}<text x="128" y="145" text-anchor="middle" dominant-baseline="middle" font-family="Arial, sans-serif" font-size="${fontSize}" font-weight="700" fill="${foreground}">${escapeXmlText(label)}</text></svg>`
}

export function getInstallSnippet(): string {
  return '<link rel="icon" href="/favicon.svg" type="image/svg+xml" sizes="any">'
}
