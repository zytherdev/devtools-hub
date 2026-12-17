'use client'

import { useState } from 'react'
import { tool } from './definition'
import { run } from './logic'

type KeywordCase = 'upper' | 'lower' | 'preserve'

export default function Tool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [keywordCase, setKeywordCase] = useState<KeywordCase>('upper')
  const [indent, setIndent] = useState<'2' | '4'>('2')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  function formatSql() {
    setError('')
    setCopied(false)
    try {
      setOutput(run(input, { keywordCase, indent }))
    } catch (cause) {
      setOutput('')
      setError(cause instanceof Error ? cause.message : 'Could not format this SQL.')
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
    const url = URL.createObjectURL(new Blob([output], { type: 'text/plain;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'formatted-query.sql'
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
        <section className="tool-panel p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <label htmlFor="sql-formatter-input" className="text-sm font-semibold text-primary">SQL query</label>
            <button type="button" onClick={() => { setInput(tool.exampleInput); setOutput(''); setError('') }} className="text-xs font-medium text-secondary hover:text-primary">Load example</button>
          </div>
          <textarea
            id="sql-formatter-input"
            value={input}
            onChange={event => setInput(event.target.value)}
            spellCheck={false}
            placeholder="Paste a SQL query to format…"
            onKeyDown={event => {
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                event.preventDefault()
                formatSql()
              }
            }}
            className="min-h-72 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#595be7]"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-secondary">{input.length.toLocaleString()} characters · Ctrl/⌘ + Enter to format</span>
            <button type="button" onClick={clear} className="text-xs text-secondary hover:text-primary">Clear</button>
          </div>
        </section>

        <section className="tool-panel p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <label htmlFor="sql-formatter-output" className="text-sm font-semibold text-primary">Formatted SQL</label>
            <span className="text-xs text-secondary">{output.length ? `${output.length.toLocaleString()} characters` : 'Result appears here'}</span>
          </div>
          <textarea id="sql-formatter-output" value={output} readOnly spellCheck={false} placeholder="Your formatted query will appear here…" className="min-h-72 w-full resize-y rounded-xl border border-border bg-input-readonly p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-[#595be7]" />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={copyOutput} disabled={!output} className="btn btn-outline text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied ? 'Copied' : 'Copy'}</button>
            <button type="button" onClick={downloadOutput} disabled={!output} className="btn btn-outline text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className="fa-solid fa-download" aria-hidden="true" />Download .sql</button>
          </div>
        </section>
      </div>

      <div className="tool-panel mt-4 flex flex-col gap-4 p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5">
        <div className="grid w-full gap-4 sm:grid-cols-2 sm:max-w-xl">
          <div>
            <label htmlFor="sql-keyword-case" className="mb-1.5 block text-sm font-medium text-primary">Keyword capitalization</label>
            <select id="sql-keyword-case" value={keywordCase} onChange={event => setKeywordCase(event.target.value as KeywordCase)} className="min-h-11 w-full rounded-lg border border-border bg-input px-3 text-sm text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-[#595be7]">
              <option value="upper">UPPERCASE</option>
              <option value="lower">lowercase</option>
              <option value="preserve">Preserve input</option>
            </select>
          </div>
          <div>
            <label htmlFor="sql-indent" className="mb-1.5 block text-sm font-medium text-primary">Continuation indent</label>
            <select id="sql-indent" value={indent} onChange={event => setIndent(event.target.value as '2' | '4')} className="min-h-11 w-full rounded-lg border border-border bg-input px-3 text-sm text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-[#595be7]">
              <option value="2">2 spaces</option>
              <option value="4">4 spaces</option>
            </select>
          </div>
        </div>
        <button type="button" onClick={formatSql} className="btn btn-primary min-h-11 w-full px-6 text-sm sm:w-auto"><i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />Format SQL</button>
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}
      <p className="mt-4 text-xs text-secondary">Formatting runs locally in your browser. Press <kbd className="rounded border border-border px-1.5 py-0.5">Ctrl</kbd> + <kbd className="rounded border border-border px-1.5 py-0.5">Enter</kbd> in the query editor to format.</p>
    </div>
  )
}
