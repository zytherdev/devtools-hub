'use client'

import { useRef, useState } from 'react'
import { tool } from './definition'
import { detectDelimiter, run } from './logic'

const DELIMITERS = [
  { value: 'auto', label: 'Detect automatically' },
  { value: ',', label: 'Comma ( , )' },
  { value: ';', label: 'Semicolon ( ; )' },
  { value: '\t', label: 'Tab' },
  { value: '|', label: 'Pipe ( | )' },
]

function delimiterName(value: string) {
  return value === '\t' ? 'tab' : value === ',' ? 'comma' : value === ';' ? 'semicolon' : 'pipe'
}

export default function Tool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [delimiter, setDelimiter] = useState('auto')
  const [headers, setHeaders] = useState(true)
  const [infer, setInfer] = useState(true)
  const [structure, setStructure] = useState('objects')
  const [summary, setSummary] = useState('')
  const [sourceName, setSourceName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  function clearResult() {
    setOutput('')
    setSummary('')
    setError('')
    setCopied(false)
  }

  function changeInput(value: string) {
    setInput(value)
    setSourceName('')
    clearResult()
  }

  async function loadFile(file?: File) {
    if (!file) return
    clearResult()
    if (file.size > 5_000_000) {
      setError('This file exceeds the 5 MB processing limit.')
      if (fileRef.current) fileRef.current.value = ''
      return
    }
    try {
      setInput(await file.text())
      setSourceName(file.name)
    } catch {
      setError('This file could not be read. Try saving it as UTF-8 text.')
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  async function convert() {
    clearResult()
    if (!input.trim()) {
      setError('Paste CSV data or choose a CSV/TSV file to convert.')
      return
    }
    if (input.length > 5_000_000) {
      setError('This input exceeds the 5 MB processing limit.')
      return
    }
    setBusy(true)
    await new Promise(resolve => window.setTimeout(resolve, 0))
    try {
      const actualDelimiter = delimiter === 'auto' ? detectDelimiter(input) : delimiter
      const result = run(input, {
        delimiter: actualDelimiter,
        headers: String(headers),
        infer: String(infer),
        structure,
        trimHeaders: 'true',
        rowWidth: 'pad',
        blankRows: 'skip',
        indent: '2',
      })
      const data: unknown = JSON.parse(result)
      const rows = Array.isArray(data) ? data.length : 0
      const first = Array.isArray(data) ? data[0] : undefined
      const columns = Array.isArray(first) ? first.length : first && typeof first === 'object' ? Object.keys(first).length : 0
      setOutput(result)
      setSummary(`${rows.toLocaleString()} ${rows === 1 ? 'row' : 'rows'} · ${columns.toLocaleString()} ${columns === 1 ? 'column' : 'columns'} · ${delimiterName(actualDelimiter)}${delimiter === 'auto' ? ' (detected)' : ''}`)
    } catch (cause) {
      setOutput('')
      setSummary('')
      setError(cause instanceof Error ? cause.message : 'Could not convert this CSV.')
    } finally {
      setBusy(false)
    }
  }

  async function copy() {
    if (!output) return
    try {
      await navigator.clipboard.writeText(output)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setError('Clipboard access was denied by this browser.')
    }
  }

  function download() {
    if (!output) return
    const url = URL.createObjectURL(new Blob([output], { type: 'application/json;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${sourceName ? sourceName.replace(/\.[^.]+$/, '') : 'csv-to-json'}.json`
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function clear() {
    setInput('')
    setSourceName('')
    setDelimiter('auto')
    setHeaders(true)
    setInfer(true)
    setStructure('objects')
    clearResult()
    if (fileRef.current) fileRef.current.value = ''
  }

  function loadExample() {
    setInput(tool.exampleInput)
    setSourceName('')
    clearResult()
  }

  return (
    <div aria-busy={busy}>
      <section aria-label="CSV conversion settings" className="mb-4 grid gap-4 rounded-xl border border-border bg-panel p-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="min-w-0">
          <label htmlFor="csv-json-delimiter" className="mb-1.5 block text-sm font-semibold text-primary">Input separator</label>
          <select id="csv-json-delimiter" value={delimiter} disabled={busy} onChange={event => { setDelimiter(event.target.value); clearResult() }} className="min-h-10 w-full rounded-lg border border-border bg-input px-3 text-sm text-primary focus:border-[#595be7] focus:outline-none">
            {DELIMITERS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor="csv-json-structure" className="mb-1.5 block text-sm font-semibold text-primary">JSON structure</label>
          <select id="csv-json-structure" value={structure} disabled={busy} onChange={event => { setStructure(event.target.value); clearResult() }} className="min-h-10 w-full rounded-lg border border-border bg-input px-3 text-sm text-primary focus:border-[#595be7] focus:outline-none">
            <option value="objects">Objects using the header row</option>
            <option value="arrays">Arrays of values</option>
          </select>
        </div>
        <div className="flex flex-col justify-center gap-3 sm:col-span-2 xl:col-span-1">
          <label htmlFor="csv-json-headers" className="flex min-h-6 items-center gap-2 text-sm text-primary">
            <input id="csv-json-headers" type="checkbox" checked={headers} disabled={busy} onChange={event => { setHeaders(event.target.checked); clearResult() }} className="h-4 w-4 rounded border-border accent-[#595be7] focus:ring-[#595be7]" />
            First row contains headers
          </label>
          <label htmlFor="csv-json-infer" className="flex min-h-6 items-center gap-2 text-sm text-primary">
            <input id="csv-json-infer" type="checkbox" checked={infer} disabled={busy} onChange={event => { setInfer(event.target.checked); clearResult() }} className="h-4 w-4 rounded border-border accent-[#595be7] focus:ring-[#595be7]" />
            Infer numbers, booleans and null
          </label>
        </div>
        <p className="text-xs leading-5 text-secondary sm:col-span-2 xl:col-span-1">Quoted separators, escaped quotes and line breaks are preserved. Blank rows are skipped; data stays in this browser.</p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="tool-panel min-w-0 p-4 sm:p-5" aria-labelledby="csv-json-input-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 id="csv-json-input-heading" className="text-sm font-semibold text-primary">CSV / TSV input</h2>
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="csv-json-file" className="sr-only">Choose a CSV or TSV file</label>
              <input ref={fileRef} id="csv-json-file" type="file" accept=".csv,.tsv,text/csv,text/tab-separated-values,text/plain" disabled={busy} onChange={event => void loadFile(event.target.files?.[0])} className="min-w-0 max-w-full text-xs text-secondary file:mr-2 file:cursor-pointer file:rounded-lg file:border file:border-border file:bg-input file:px-2.5 file:py-1.5 file:text-xs file:text-primary focus:outline-none focus:ring-2 focus:ring-[#595be7]" />
              <button type="button" onClick={loadExample} disabled={busy} className="text-xs font-medium text-secondary hover:text-primary disabled:opacity-50">Load example</button>
            </div>
          </div>
          <textarea
            id="csv-json-input"
            value={input}
            disabled={busy}
            onChange={event => changeInput(event.target.value)}
            spellCheck={false}
            aria-label="CSV or TSV data"
            placeholder="Paste CSV or spreadsheet cells here…"
            onKeyDown={event => {
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                event.preventDefault()
                void convert()
              }
            }}
            className="min-h-72 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="min-w-0 truncate text-xs text-secondary" aria-live="polite">{sourceName || `${input.length.toLocaleString()} characters · Ctrl/⌘ + Enter to convert`}</span>
            <button type="button" onClick={clear} disabled={busy} className="text-xs text-secondary hover:text-primary disabled:opacity-50">Clear</button>
          </div>
        </section>

        <section className="tool-panel min-w-0 p-4 sm:p-5" aria-labelledby="csv-json-output-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 id="csv-json-output-heading" className="text-sm font-semibold text-primary">JSON output</h2>
            <span className="text-xs text-secondary" aria-live="polite">{summary || (output ? `${output.length.toLocaleString()} characters` : 'Ready')}</span>
          </div>
          <textarea id="csv-json-output" value={output} readOnly spellCheck={false} aria-label="Converted JSON output" placeholder="Your JSON will appear here…" className="min-h-72 w-full resize-y rounded-xl border border-border bg-input-readonly p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:outline-none" />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => void copy()} disabled={!output} className="btn btn-outline text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied ? 'Copied' : 'Copy JSON'}</button>
            <button type="button" onClick={download} disabled={!output} className="btn btn-outline text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className="fa-solid fa-download" aria-hidden="true" />Download JSON</button>
          </div>
        </section>
      </div>

      <div className="mt-4 flex flex-col items-stretch justify-end gap-2 sm:flex-row sm:items-center">
        <p className="text-center text-xs text-secondary sm:mr-2">No upload is needed; conversion runs locally.</p>
        <button type="button" onClick={() => void convert()} disabled={busy} className="btn btn-primary min-h-11 px-6 text-sm disabled:opacity-60"><i className={`fa-solid ${busy ? 'fa-spinner fa-spin' : 'fa-wand-magic-sparkles'}`} aria-hidden="true" />{busy ? 'Converting…' : 'Convert to JSON'}</button>
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}
    </div>
  )
}
