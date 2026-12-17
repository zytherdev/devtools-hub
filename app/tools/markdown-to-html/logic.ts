function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!)
}

const MAX_MARKDOWN_LENGTH = 200_000

function safeHref(value: string): string {
  const href = value.trim()
  if (!href || /[\u0000-\u001f\u007f]/.test(href)) return '#'
  if (href.startsWith('#')) return href

  // A protocol-relative URL (//host) is external, not a site-root path.
  // Keep only unambiguous root-relative paths and reject backslash variants.
  if (href.startsWith('/') && !href.startsWith('//') && !href.includes('\\')) return href

  if (/^https?:\/\//i.test(href)) {
    try {
      const url = new URL(href)
      if ((url.protocol === 'http:' || url.protocol === 'https:') && url.hostname && !url.username && !url.password) {
        return url.href
      }
    } catch {
      // Invalid URLs are rendered as inert fragments below.
    }
    return '#'
  }

  if (/^mailto:[^\s<>]+$/i.test(href)) return href
  return '#'
}

function unescapeInlineEntities(value: string): string {
  return value.replace(/&amp;|&lt;|&gt;|&quot;|&#39;/g, entity => ({
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'"
  })[entity]!)
}

function markdownInline(line: string): string {
  let html = escapeHtml(line)
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_match, label: string, href: string) => {
      const safe = safeHref(unescapeInlineEntities(href))
      return `<a href="${escapeHtml(safe)}">${label}</a>`
    })
  return html
}

function markdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n')
  const out: string[] = []
  let inList: 'ul' | 'ol' | null = null
  let inCode = false
  let codeLanguage = ''
  let codeLines: string[] = []
  let paragraphLines: string[] = []
  const flushParagraph = () => {
    if (!paragraphLines.length) return
    const rendered = paragraphLines.map((paragraphLine, index) => {
      const hardBreak = / {2,}$/.test(paragraphLine) || /\\$/.test(paragraphLine)
      const content = hardBreak ? paragraphLine.replace(/ {2,}$/, '').replace(/\\$/, '') : paragraphLine
      const separator = index === paragraphLines.length - 1 ? '' : hardBreak ? '<br>\n' : '\n'
      return `${markdownInline(content)}${separator}`
    }).join('')
    out.push(`<p>${rendered}</p>`)
    paragraphLines = []
  }
  const closeList = () => { if (inList) { out.push(`</${inList}>`); inList = null } }
  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      flushParagraph()
      closeList()
      if (inCode) { out.push(`<pre><code${codeLanguage ? ` class="language-${escapeHtml(codeLanguage)}"` : ''}>${escapeHtml(codeLines.join('\n'))}</code></pre>`); inCode = false; codeLines = [] }
      else { inCode = true; codeLanguage = line.trim().slice(3).trim() }
      continue
    }
    if (inCode) { codeLines.push(line); continue }
    const heading = line.match(/^\s*(#{1,6})\s+(.+)$/)
    if (heading) { flushParagraph(); closeList(); const level = heading[1].length; out.push(`<h${level}>${markdownInline(heading[2])}</h${level}>`); continue }
    const item = line.match(/^\s*([-*+]\s+|\d+\.\s+)(.*)$/)
    if (item) { flushParagraph(); const kind = /^\d/.test(item[1]) ? 'ol' : 'ul'; if (inList !== kind) { closeList(); inList = kind; out.push(`<${kind}>`) } out.push(`<li>${markdownInline(item[2])}</li>`); continue }
    closeList()
    if (/^\s*>/.test(line)) { flushParagraph(); out.push(`<blockquote>${markdownInline(line.replace(/^\s*>\s?/, ''))}</blockquote>`); continue }
    if (/^\s*([-*_]\s*){3,}$/.test(line)) { flushParagraph(); out.push('<hr>'); continue }
    if (!line.trim()) { flushParagraph(); continue }
    paragraphLines.push(line)
  }
  flushParagraph()
  closeList()
  if (inCode) out.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`)
  return out.join('\n')
}

export function run(input: string, _options: Record<string, string>): string {
  void _options
  if (!input.trim()) throw new Error('Paste Markdown to convert.')
  if (input.length > MAX_MARKDOWN_LENGTH) {
    throw new Error(`Markdown is too long. The maximum input is ${MAX_MARKDOWN_LENGTH.toLocaleString('en-US')} characters.`)
  }
  return markdownToHtml(input)
}
