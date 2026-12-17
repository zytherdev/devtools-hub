import type { ToolOptions } from '@/app/tools/types'

const MAX_INPUT_CHARACTERS = 100_000
const MAX_DIRECTIVES = 1_000

function ensureOptions(options: ToolOptions): void {
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new Error('Options must be an object.')
  const allowed = new Set(['userAgent', 'allow', 'crawlDelay', 'sitemap'])
  const unknown = Object.keys(options).find(key => !allowed.has(key))
  if (unknown) throw new Error(`Unknown option: ${unknown}.`)
  for (const [key, value] of Object.entries(options)) {
    if (typeof value !== 'string') throw new Error(`${key} must be a string.`)
  }
}

function parsePaths(value: string, name: string): string[] {
  // Do not trim non-empty entries: that would silently change the requested rule.
  const paths = value.split(/\r\n|\n|\r/).filter(path => path.length > 0)
  if (paths.length > MAX_DIRECTIVES) throw new Error(`${name} may contain at most ${MAX_DIRECTIVES} paths.`)
  for (const path of paths) {
    if (path.length > 2_048 || !path.startsWith('/') || /[\s\u0000-\u001f\u007f#]/.test(path)) {
      throw new Error(`${name} entries must be paths beginning with /, with no spaces, control characters, or fragments.`)
    }
  }
  return [...new Set(paths)]
}

function parseSitemaps(value: string): string[] {
  const urls = value.split(/\r\n|\n|\r/).map(item => item.trim()).filter(Boolean)
  if (urls.length > 50) throw new Error('sitemap may contain at most 50 URLs.')
  return [...new Set(urls.map(item => {
    let url: URL
    try { url = new URL(item) } catch { throw new Error(`Invalid sitemap URL: ${item}`) }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.hash) {
      throw new Error('Sitemap entries must be absolute HTTP(S) URLs without credentials or fragments.')
    }
    return url.href
  }))]
}

export type RobotsPolicyGroup = {
  userAgent: string
  allow: string[]
  disallow: string[]
}

export type RobotsPolicyOptions = {
  sitemap?: string
  crawlDelay?: string
}

function validateCrawlDelay(value: string): void {
  if (value && (!/^\d+$/.test(value) || Number(value) > 86_400)) {
    throw new Error('crawlDelay must be a whole number from 0 to 86400 seconds.')
  }
}

/** Generate a standards-shaped file from independently editable crawler groups. */
export function generateRobotsTxt(groups: RobotsPolicyGroup[], options: RobotsPolicyOptions = {}): string {
  if (!Array.isArray(groups) || groups.length < 1 || groups.length > 100) {
    throw new Error('Add between 1 and 100 crawler groups.')
  }
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new Error('Options must be an object.')
  const unknownOption = Object.keys(options).find(key => !['sitemap', 'crawlDelay'].includes(key))
  if (unknownOption) throw new Error(`Unknown option: ${unknownOption}.`)
  if (options.sitemap !== undefined && typeof options.sitemap !== 'string') throw new Error('sitemap must be a string.')
  if (options.crawlDelay !== undefined && typeof options.crawlDelay !== 'string') throw new Error('crawlDelay must be a string.')

  const crawlDelay = options.crawlDelay ?? ''
  validateCrawlDelay(crawlDelay)
  const sitemaps = parseSitemaps(options.sitemap ?? '')
  const merged = new Map<string, { userAgent: string; allow: string[]; disallow: string[] }>()

  for (const [index, group] of groups.entries()) {
    if (!group || typeof group !== 'object' || Array.isArray(group)) throw new Error(`Crawler group ${index + 1} must be an object.`)
    const { userAgent } = group
    if (typeof userAgent !== 'string' || !/^(?:\*|[A-Za-z_-]{1,80})$/.test(userAgent)) {
      throw new Error(`Crawler group ${index + 1} user-agent must be * or a product token containing only letters, underscores, or hyphens (RFC 9309).`)
    }
    if (!Array.isArray(group.allow) || group.allow.some(path => typeof path !== 'string')) {
      throw new Error(`Crawler group ${index + 1} allow rules must be a list of paths.`)
    }
    if (!Array.isArray(group.disallow) || group.disallow.some(path => typeof path !== 'string')) {
      throw new Error(`Crawler group ${index + 1} disallow rules must be a list of paths.`)
    }
    const allow = parsePaths(group.allow.join('\n'), `Crawler group ${index + 1} allow`)
    const disallow = parsePaths(group.disallow.join('\n'), `Crawler group ${index + 1} disallow`)
    const key = userAgent.toLowerCase()
    const existing = merged.get(key)
    if (existing) {
      existing.allow = [...new Set([...existing.allow, ...allow])]
      existing.disallow = [...new Set([...existing.disallow, ...disallow])]
    } else {
      merged.set(key, { userAgent, allow, disallow })
    }
  }

  const groupsText = [...merged.values()].map(group => {
    const lines = [`User-agent: ${group.userAgent}`]
    for (const path of group.allow) lines.push(`Allow: ${path}`)
    // RFC 9309 recommends Allow when equally specific Allow and Disallow rules conflict.
    for (const path of group.disallow.filter(path => !group.allow.includes(path))) lines.push(`Disallow: ${path}`)
    if (crawlDelay) lines.push(`Crawl-delay: ${crawlDelay}`)
    return lines.join('\n')
  })
  const lines = [...groupsText, ...sitemaps.map(sitemap => `Sitemap: ${sitemap}`)]
  return `${lines.join('\n\n')}\n`
}

export function run(input: string, options: ToolOptions = {}): string {
  if (typeof input !== 'string') throw new Error('Input must be text.')
  if (input.length > MAX_INPUT_CHARACTERS) throw new Error(`Input must be no more than ${MAX_INPUT_CHARACTERS.toLocaleString('en-US')} characters.`)
  ensureOptions(options)

  const userAgent = options.userAgent ?? '*'
  if (!/^(?:\*|[A-Za-z_-]{1,80})$/.test(userAgent)) throw new Error('userAgent must be * or a product token containing only letters, underscores, or hyphens (RFC 9309).')
  const allow = parsePaths(options.allow ?? '', 'allow')
  const disallow = parsePaths(input, 'Disallow input')
  const sitemaps = parseSitemaps(options.sitemap ?? '')
  const crawlDelay = options.crawlDelay ?? ''
  validateCrawlDelay(crawlDelay)

  const lines = [`User-agent: ${userAgent}`]
  for (const path of allow) lines.push(`Allow: ${path}`)
  for (const path of disallow) lines.push(`Disallow: ${path}`)
  if (crawlDelay) lines.push(`Crawl-delay: ${crawlDelay}`)
  for (const sitemap of sitemaps) lines.push(`Sitemap: ${sitemap}`)
  return `${lines.join('\n')}\n`
}
