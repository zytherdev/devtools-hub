'use client'

import { useState } from 'react'
import type { ToolOptions } from '@/app/tools/types'
import { tool } from './definition'
import { countLines, run } from './logic'

export default function Tool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [caseSensitive, setCaseSensitive] = useState(tool.defaultOptions.caseSensitive === 'true')
  const [trimWhitespace, setTrimWhitespace] = useState(tool.defaultOptions.trimWhitespace === 'true')
  const [keepEmpty, setKeepEmpty] = useState(tool.defaultOptions.keepEmpty === 'true')
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [hasResult, setHasResult] = useState(false)

  function invalidateResult() {
    setOutput('')
    setError('')
    setFeedback('')
    setHasResult(false)
  }

  function process() {
    invalidateResult()
    try {
      const options: ToolOptions = {
        caseSensitive: String(caseSensitive),
        trimWhitespace: String(trimWhitespace),
        keepEmpty: String(keepEmpty),
      }
      setOutput(run(input, options))
      setHasResult(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not remove duplicate lines.')
    }
  }

  async function copyResult() {
    if (!hasResult || !output) return
    try {
      await navigator.clipboard.writeText(output)
      setFeedback('Unique lines copied.')
    } catch {
      setError('Clipboard access was denied by this browser.')
    }
  }

  function downloadResult() {
    if (!hasResult || !output) return
    const url = URL.createObjectURL(new Blob([output], { type: 'text/plain;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'unique-lines.txt'
    link.click()
    URL.revokeObjectURL(url)
  }

  function clearInput() {
    setInput('')
    invalidateResult()
  }

  const checkboxClass = 'h-4 w-4 rounded border-border accent-[#ef4444] focus:ring-2 focus:ring-border-focus'
  const inputClass = 'min-h-64 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#ef4444] focus:outline-none focus:ring-2 focus:ring-border-focus'

  return (
    <div className="space-y-4">
      <section className="tool-panel p-4 sm:p-5" aria-labelledby="dedupe-options-heading">
        <h2 id="dedupe-options-heading" className="mb-4 font-semibold text-primary">Duplicate matching</h2>
        <fieldset className="grid gap-x-5 gap-y-3 sm:grid-cols-3">
          <legend className="sr-only">Line comparison options</legend>
          <label className="flex min-h-11 items-center gap-2 text-sm text-primary">
            <input type="checkbox" checked={caseSensitive} onChange={event => { setCaseSensitive(event.target.checked); invalidateResult() }} className={checkboxClass} />
            Case-sensitive matching
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm text-primary">
            <input type="checkbox" checked={trimWhitespace} onChange={event => { setTrimWhitespace(event.target.checked); invalidateResult() }} className={checkboxClass} />
            Trim leading and trailing spaces
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm text-primary">
            <input type="checkbox" checked={keepEmpty} onChange={event => { setKeepEmpty(event.target.checked); invalidateResult() }} className={checkboxClass} />
            Keep one empty line
          </label>
        </fieldset>
        <p className="mt-3 text-xs leading-5 text-secondary">The first matching line is kept in its original position. Line endings are normalized in the result.</p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="tool-panel p-4 sm:p-5" aria-labelledby="dedupe-input-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <label id="dedupe-input-heading" htmlFor="dedupe-input" className="text-sm font-semibold text-primary">Lines to clean</label>
            <button type="button" onClick={() => { setInput(tool.exampleInput); invalidateResult() }} className="min-h-9 rounded-lg px-2 text-xs font-medium text-secondary hover:bg-panel hover:text-primary focus:outline-none focus:ring-2 focus:ring-border-focus">Load example</button>
          </div>
          <textarea
            id="dedupe-input"
            value={input}
            onChange={event => { setInput(event.target.value); invalidateResult() }}
            spellCheck={false}
            placeholder="Paste one item per line…"
            onKeyDown={event => {
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                event.preventDefault()
                process()
              }
            }}
            className={inputClass}
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-secondary" aria-live="polite">{input.length.toLocaleString()} characters · {countLines(input).toLocaleString()} lines · Ctrl/⌘ + Enter to clean</span>
            <button type="button" onClick={clearInput} className="min-h-9 rounded-lg px-2 text-xs text-secondary hover:bg-panel hover:text-primary focus:outline-none focus:ring-2 focus:ring-border-focus">Clear</button>
          </div>
        </section>

        <section className="tool-panel p-4 sm:p-5" aria-labelledby="dedupe-output-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <label id="dedupe-output-heading" htmlFor="dedupe-output" className="text-sm font-semibold text-primary">Unique lines</label>
            <span className="text-xs text-secondary" aria-live="polite">{hasResult ? `${countLines(output).toLocaleString()} kept · ${Math.max(0, countLines(input) - countLines(output)).toLocaleString()} removed` : 'Result appears here'}</span>
          </div>
          <textarea id="dedupe-output" value={output} readOnly spellCheck={false} placeholder="Your deduplicated lines will appear here…" className={`${inputClass} bg-input-readonly focus:border-border`} />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={copyResult} disabled={!hasResult || !output} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className="fa-solid fa-copy" aria-hidden="true" />Copy</button>
            <button type="button" onClick={downloadResult} disabled={!hasResult || !output} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className="fa-solid fa-download" aria-hidden="true" />Download</button>
          </div>
        </section>
      </div>

      <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center">
        <button type="button" onClick={process} className="btn btn-primary min-h-11 w-full px-6 text-sm sm:w-auto"><i className="fa-solid fa-eraser" aria-hidden="true" />Remove duplicates</button>
        <span role="status" className="text-sm text-secondary">{feedback}</span>
      </div>
      {error && <p role="alert" className="rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}
      <p className="text-xs text-secondary">Your text stays in this browser. Deduplication is performed locally.</p>
    </div>
  )
}
