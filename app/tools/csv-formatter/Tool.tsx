'use client'

import { useState } from 'react'
import { tool } from './definition'
import { run } from './logic'

export default function Tool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [delimiter, setDelimiter] = useState('auto')
  const [outputDelimiter, setOutputDelimiter] = useState(',')
  const [trimWhitespace, setTrimWhitespace] = useState(false)
  const [skipEmptyRows, setSkipEmptyRows] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [hasResult, setHasResult] = useState(false)

  async function process() {
    setError('')
    setCopied(false)
    if (!input.trim()) {
      setOutput('')
      setHasResult(false)
      setError('Paste data to process.')
      return
    }
    setBusy(true)
    // Let the busy state paint before parsing a larger local input.
    await new Promise(resolve => window.setTimeout(resolve, 0))
    try {
      setOutput(run(input, { delimiter, outputDelimiter, trimWhitespace, skipEmptyRows }))
      setHasResult(true)
    } catch (cause) {
      setOutput('')
      setHasResult(false)
      setError(cause instanceof Error ? cause.message : 'Could not format this CSV.')
    } finally {
      setBusy(false)
    }
  }

  async function copy() {
    if (!hasResult) return
    try {
      await navigator.clipboard.writeText(output)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setError('Clipboard access was denied by this browser.')
    }
  }

  function download() {
    if (!hasResult) return
    const url = URL.createObjectURL(new Blob([output], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'csv-formatter.csv'
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function clear() {
    setInput('')
    setOutput('')
    setError('')
    setHasResult(false)
    setCopied(false)
    setDelimiter('auto')
    setOutputDelimiter(',')
    setTrimWhitespace(false)
    setSkipEmptyRows(true)
  }

  function loadExample() {
    setInput(tool.exampleInput)
    setOutput('')
    setError('')
    setHasResult(false)
    setCopied(false)
  }

  return (
    <div aria-busy={busy}>
      <div className="mb-4 grid gap-4 rounded-xl border border-border bg-panel p-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="min-w-0">
          <label htmlFor="csv-delimiter" className="mb-1.5 block text-sm font-semibold text-primary">Input delimiter</label>
          <select
            id="csv-delimiter"
            value={delimiter}
            disabled={busy}
            onChange={event => { setDelimiter(event.target.value); setOutput(''); setError(''); setHasResult(false); setCopied(false) }}
            className="min-h-10 w-full rounded-lg border border-border bg-input px-3 text-sm text-primary focus:border-[#595be7] focus:outline-none"
          >
            <option value="auto">Auto detect</option>
            <option value=",">Comma ( , )</option>
            <option value=";">Semicolon ( ; )</option>
            <option value="\t">Tab</option>
            <option value="|">Pipe ( | )</option>
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor="csv-output-delimiter" className="mb-1.5 block text-sm font-semibold text-primary">Output delimiter</label>
          <select id="csv-output-delimiter" value={outputDelimiter} disabled={busy} onChange={event => { setOutputDelimiter(event.target.value); setOutput(''); setError(''); setHasResult(false); setCopied(false) }} className="min-h-10 w-full rounded-lg border border-border bg-input px-3 text-sm text-primary focus:border-[#595be7] focus:outline-none">
            <option value=",">Comma ( , )</option>
            <option value=";">Semicolon ( ; )</option>
            <option value="\t">Tab</option>
            <option value="|">Pipe ( | )</option>
          </select>
        </div>
        <div className="flex flex-col justify-center gap-3 sm:col-span-2 xl:col-span-1">
          <label htmlFor="csv-trim-whitespace" className="flex min-h-6 items-center gap-2 text-sm text-primary">
            <input id="csv-trim-whitespace" type="checkbox" checked={trimWhitespace} disabled={busy} onChange={event => { setTrimWhitespace(event.target.checked); setOutput(''); setError(''); setHasResult(false); setCopied(false) }} className="h-4 w-4 rounded border-border accent-[#595be7] focus:ring-[#595be7]" />
            Trim cell whitespace
          </label>
          <label htmlFor="csv-skip-empty-rows" className="flex min-h-6 items-center gap-2 text-sm text-primary">
            <input id="csv-skip-empty-rows" type="checkbox" checked={skipEmptyRows} disabled={busy} onChange={event => { setSkipEmptyRows(event.target.checked); setOutput(''); setError(''); setHasResult(false); setCopied(false) }} className="h-4 w-4 rounded border-border accent-[#595be7] focus:ring-[#595be7]" />
            Skip blank lines
          </label>
        </div>
        <p className="text-xs leading-5 text-secondary sm:col-span-2 xl:col-span-1">Quoted commas and line breaks are preserved; record endings normalize to LF. Spaces are preserved unless trimming is enabled. Maximum input: 5,242,880 characters.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="tool-panel min-w-0 p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <label htmlFor="csv-input" className="text-sm font-semibold text-primary">CSV input</label>
            <button type="button" onClick={loadExample} disabled={busy} className="text-xs font-medium text-secondary hover:text-primary disabled:opacity-50">Load example</button>
          </div>
          <textarea
            id="csv-input"
            value={input}
            disabled={busy}
            onChange={event => { setInput(event.target.value); setOutput(''); setError(''); setHasResult(false); setCopied(false) }}
            spellCheck={false}
            placeholder="Paste CSV data…"
            onKeyDown={event => {
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                event.preventDefault()
                void process()
              }
            }}
            className="min-h-72 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-secondary">{input.length.toLocaleString()} / 5,242,880 characters · Ctrl/⌘ + Enter to run</span>
            <button type="button" onClick={clear} disabled={busy} className="text-xs text-secondary hover:text-primary disabled:opacity-50">Clear</button>
          </div>
        </section>

        <section className="tool-panel min-w-0 p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <label htmlFor="csv-output" className="text-sm font-semibold text-primary">Formatted CSV</label>
            <span className="text-xs text-secondary" aria-live="polite">{hasResult ? `${output.length.toLocaleString()} characters` : 'No result yet'}</span>
          </div>
          <textarea id="csv-output" value={output} readOnly spellCheck={false} placeholder="Your formatted CSV will appear here…" className="min-h-72 w-full resize-y rounded-xl border border-border bg-input-readonly p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:outline-none" />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => void copy()} disabled={!hasResult} className="btn btn-outline text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied ? 'Copied' : 'Copy'}</button>
            <button type="button" onClick={download} disabled={!hasResult} className="btn btn-outline text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className="fa-solid fa-download" aria-hidden="true" />Download CSV</button>
          </div>
        </section>
      </div>

      <div className="mt-4 flex flex-col items-stretch justify-end gap-2 sm:flex-row sm:items-center">
        <p className="text-center text-xs text-secondary sm:mr-2">Data stays in this browser; no network request is made to format it.</p>
        <button type="button" onClick={() => void process()} disabled={busy} className="btn btn-primary min-h-11 px-6 text-sm disabled:opacity-60"><i className={`fa-solid ${busy ? 'fa-spinner fa-spin' : 'fa-wand-magic-sparkles'}`} aria-hidden="true" />{busy ? 'Formatting…' : 'Format CSV'}</button>
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}
    </div>
  )
}
