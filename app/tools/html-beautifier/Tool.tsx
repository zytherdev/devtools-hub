'use client'

import { useState } from 'react'
import { run } from './logic'
import { tool } from './definition'

export default function Tool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [indentation, setIndentation] = useState('2')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  function format() {
    setError('')
    setCopied(false)
    try {
      setOutput(run(input, { indentation }))
    } catch (cause) {
      setOutput('')
      setError(cause instanceof Error ? cause.message : 'Could not format this HTML.')
    }
  }

  async function copyOutput() {
    if (!output) return
    try {
      await navigator.clipboard.writeText(output)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setError('Clipboard access was denied by this browser.')
    }
  }

  function downloadOutput() {
    if (!output) return
    const url = URL.createObjectURL(new Blob([output], { type: 'text/html;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${tool.id}.html`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  function clear() {
    setInput('')
    setOutput('')
    setError('')
    setCopied(false)
  }

  return (
    <div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="tool-panel p-4 sm:p-5" aria-labelledby="html-beautifier-input-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <label id="html-beautifier-input-heading" htmlFor="html-beautifier-input" className="text-sm font-semibold text-primary">HTML to format</label>
            <button type="button" onClick={() => { setInput(tool.exampleInput); setOutput(''); setError('') }} className="text-xs font-medium text-secondary hover:text-primary">Load example</button>
          </div>
          <textarea
            id="html-beautifier-input"
            value={input}
            onChange={event => { setInput(event.target.value); setOutput(''); setError('') }}
            spellCheck={false}
            aria-describedby="html-beautifier-shortcut"
            placeholder="Paste HTML markup…"
            onKeyDown={event => {
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                event.preventDefault()
                format()
              }
            }}
            className="min-h-72 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#595be7]"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span id="html-beautifier-shortcut" className="text-xs text-secondary">{input.length.toLocaleString()} characters · Ctrl/⌘ + Enter to format</span>
            <button type="button" onClick={clear} className="text-xs text-secondary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#595be7]">Clear</button>
          </div>
        </section>

        <section className="tool-panel p-4 sm:p-5" aria-labelledby="html-beautifier-output-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <label id="html-beautifier-output-heading" htmlFor="html-beautifier-output" className="text-sm font-semibold text-primary">Formatted HTML</label>
            <span className="text-xs text-secondary" aria-live="polite">{output ? `${output.length.toLocaleString()} characters` : 'Ready'}</span>
          </div>
          <textarea id="html-beautifier-output" value={output} readOnly spellCheck={false} placeholder="Formatted markup will appear here…" className="min-h-72 w-full resize-y rounded-xl border border-border bg-input-readonly p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-[#595be7]" />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={copyOutput} disabled={!output} className="btn btn-outline text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied ? 'Copied' : 'Copy'}</button>
            <button type="button" onClick={downloadOutput} disabled={!output} className="btn btn-outline text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className="fa-solid fa-download" aria-hidden="true" />Download .html</button>
          </div>
        </section>
      </div>

      <div className="mt-4 flex flex-col gap-3 rounded-xl border border-border bg-panel p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5">
        <div className="w-full sm:max-w-xs">
          <label htmlFor="html-beautifier-indentation" className="mb-1.5 block text-sm font-medium text-primary">Indentation</label>
          <select id="html-beautifier-indentation" value={indentation} onChange={event => setIndentation(event.target.value)} className="min-h-11 w-full rounded-lg border border-border bg-input px-3 text-sm text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-[#595be7]">
            <option value="2">2 spaces</option>
            <option value="4">4 spaces</option>
            <option value="tab">Tabs</option>
          </select>
        </div>
        <button type="button" onClick={format} className="btn btn-primary min-h-11 w-full px-6 text-sm sm:w-auto"><i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />Format HTML</button>
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}
    </div>
  )
}
