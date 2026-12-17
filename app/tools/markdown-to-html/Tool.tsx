'use client'

import { useMemo, useState } from 'react'
import { run } from './logic'
import { tool } from './definition'

const MAX_MARKDOWN_LENGTH = 200_000

type Conversion = { html: string; error: string }

export default function Tool() {
  const [markdown, setMarkdown] = useState('')
  const [activeTab, setActiveTab] = useState<'preview' | 'html'>('preview')
  const [feedback, setFeedback] = useState('')
  const conversion = useMemo<Conversion>(() => {
    if (!markdown.trim()) return { html: '', error: '' }
    try {
      return { html: run(markdown, {}), error: '' }
    } catch (cause) {
      return { html: '', error: cause instanceof Error ? cause.message : 'Could not convert this Markdown.' }
    }
  }, [markdown])

  function updateMarkdown(value: string) {
    setMarkdown(value)
    setFeedback('')
  }

  function clear() {
    updateMarkdown('')
    setActiveTab('preview')
  }

  async function copyHtml() {
    if (!conversion.html) return
    try {
      await navigator.clipboard.writeText(conversion.html)
      setFeedback('HTML copied to the clipboard.')
    } catch {
      setFeedback('Clipboard access was denied by this browser.')
    }
  }

  function downloadHtml() {
    if (!conversion.html) return
    const url = URL.createObjectURL(new Blob([conversion.html], { type: 'text/html;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${tool.id}.html`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
    setFeedback('Download started: markdown-to-html.html')
  }

  const previewDocument = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{font:16px/1.6 system-ui,sans-serif;color:#1f2937;margin:1rem;overflow-wrap:anywhere}pre{overflow:auto;padding:1rem;background:#f3f4f6;border-radius:.5rem}code{font-family:ui-monospace,monospace}blockquote{border-left:3px solid #9ca3af;margin-left:0;padding-left:1rem;color:#4b5563}img{max-width:100%}</style></head><body>${conversion.html}</body></html>`

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="tool-panel min-w-0 p-4 sm:p-5" aria-labelledby="markdown-editor-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <label id="markdown-editor-heading" htmlFor="markdown-to-html-input" className="flex items-center gap-2 text-sm font-semibold text-primary">
              <i className="fa-brands fa-markdown text-secondary" aria-hidden="true" />Markdown
            </label>
            <span className={`rounded-full border border-border bg-input px-3 py-1 text-xs ${markdown.length > MAX_MARKDOWN_LENGTH ? 'text-red-600 dark:text-red-300' : 'text-secondary'}`}>
              {markdown.length.toLocaleString()} / {MAX_MARKDOWN_LENGTH.toLocaleString()} characters
            </span>
          </div>
          <textarea
            id="markdown-to-html-input"
            value={markdown}
            onChange={event => updateMarkdown(event.target.value)}
            onKeyDown={event => {
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                event.preventDefault()
                setActiveTab('preview')
              }
            }}
            aria-describedby="markdown-to-html-help markdown-to-html-status"
            spellCheck={false}
            placeholder="Write or paste Markdown here…"
            className="min-h-80 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:outline-none focus:ring-2 focus:ring-border-focus"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p id="markdown-to-html-help" className="text-xs text-secondary">Live conversion · Raw HTML is escaped</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => updateMarkdown(tool.exampleInput)} className="btn btn-outline min-h-9 px-3 text-xs">Load example</button>
              <button type="button" onClick={clear} disabled={!markdown} className="btn btn-outline min-h-9 px-3 text-xs disabled:cursor-not-allowed disabled:opacity-40">Clear</button>
            </div>
          </div>
        </section>

        <section className="tool-panel min-w-0 p-4 sm:p-5" aria-labelledby="markdown-result-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 id="markdown-result-heading" className="text-sm font-semibold text-primary">Result</h2>
            <span className="text-xs text-secondary">{conversion.html.length.toLocaleString()} HTML characters</span>
          </div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div role="tablist" aria-label="Markdown conversion result" className="flex rounded-lg border border-border p-1">
              <button type="button" role="tab" id="markdown-preview-tab" aria-selected={activeTab === 'preview'} aria-controls="markdown-preview-panel" onClick={() => setActiveTab('preview')} className={`rounded-md px-3 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${activeTab === 'preview' ? 'bg-input text-primary' : 'text-secondary hover:text-primary'}`}>Preview</button>
              <button type="button" role="tab" id="markdown-html-tab" aria-selected={activeTab === 'html'} aria-controls="markdown-html-panel" onClick={() => setActiveTab('html')} className={`rounded-md px-3 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${activeTab === 'html' ? 'bg-input text-primary' : 'text-secondary hover:text-primary'}`}>HTML</button>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={copyHtml} disabled={!conversion.html} className="btn btn-outline min-h-9 px-3 text-xs disabled:cursor-not-allowed disabled:opacity-40"><i className="fa-solid fa-copy" aria-hidden="true" />Copy HTML</button>
              <button type="button" onClick={downloadHtml} disabled={!conversion.html} className="btn btn-outline min-h-9 px-3 text-xs disabled:cursor-not-allowed disabled:opacity-40"><i className="fa-solid fa-download" aria-hidden="true" />Download .html</button>
            </div>
          </div>

          <div id="markdown-preview-panel" role="tabpanel" aria-labelledby="markdown-preview-tab" hidden={activeTab !== 'preview'}>
            {conversion.html ? (
              <iframe title="Rendered Markdown preview" sandbox="" srcDoc={previewDocument} className="min-h-80 w-full rounded-xl border border-border bg-white" />
            ) : (
              <div className="flex min-h-80 items-center justify-center rounded-xl border border-dashed border-border bg-input-readonly p-6 text-center text-sm text-secondary">Your rendered preview will appear here as you type.</div>
            )}
          </div>
          <div id="markdown-html-panel" role="tabpanel" aria-labelledby="markdown-html-tab" hidden={activeTab !== 'html'}>
            <textarea aria-label="Generated HTML" value={conversion.html} readOnly spellCheck={false} placeholder="Generated HTML will appear here…" className="min-h-80 w-full resize-y rounded-xl border border-border bg-input-readonly p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:outline-none focus:ring-2 focus:ring-border-focus" />
          </div>
        </section>
      </div>
      <p id="markdown-to-html-status" role={conversion.error ? 'alert' : 'status'} aria-live={conversion.error ? 'assertive' : 'polite'} className={`min-h-6 text-sm ${conversion.error ? 'text-red-600 dark:text-red-300' : 'text-secondary'}`}>
        {conversion.error || feedback || 'Conversion runs locally in your browser. Use Ctrl/⌘ + Enter to switch to the preview.'}
      </p>
    </div>
  )
}
