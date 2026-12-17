'use client'

import { useState } from 'react'
import { tool } from './definition'
import { run } from './logic'
import type { ToolOptions } from '@/app/tools/types'

const ORDER_CHOICES = [
  { value: 'alphabetical-asc', label: 'Alphabetical (A → Z)' },
  { value: 'alphabetical-desc', label: 'Alphabetical (Z → A)' },
  { value: 'natural-asc', label: 'Natural (file2 before file10)' },
  { value: 'natural-desc', label: 'Natural (descending)' },
  { value: 'numeric-asc', label: 'Numbers (ascending)' },
  { value: 'numeric-desc', label: 'Numbers (descending)' },
  { value: 'length-asc', label: 'Line length (shortest first)' },
  { value: 'length-desc', label: 'Line length (longest first)' },
  { value: 'reverse', label: 'Reverse input order' },
]

function countLines(value: string) {
  if (!value) return 0
  const normalized = value.replace(/\r\n?/g, '\n')
  return normalized.split('\n').length - Number(normalized.endsWith('\n'))
}

export default function Tool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [order, setOrder] = useState(tool.defaultOptions.order)
  const [unique, setUnique] = useState(false)
  const [trimWhitespace, setTrimWhitespace] = useState(false)
  const [ignoreEmpty, setIgnoreEmpty] = useState(false)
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
        order,
        unique: String(unique),
        trimWhitespace: String(trimWhitespace),
        ignoreEmpty: String(ignoreEmpty),
      }
      setOutput(run(input, options))
      setHasResult(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not sort these lines.')
    }
  }

  async function copyResult() {
    if (!hasResult || !output) return
    try {
      await navigator.clipboard.writeText(output)
      setFeedback('Sorted lines copied.')
    } catch {
      setError('Clipboard access was denied by this browser.')
    }
  }

  function downloadResult() {
    if (!hasResult || !output) return
    const url = URL.createObjectURL(new Blob([output], { type: 'text/plain;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'sorted-lines.txt'
    link.click()
    URL.revokeObjectURL(url)
  }

  function clearInput() {
    setInput('')
    invalidateResult()
  }

  const checkboxClass = 'h-4 w-4 rounded border-border accent-[#10b981] focus:ring-2 focus:ring-border-focus'
  const selectClass = 'mt-1 w-full rounded-lg border border-border bg-input px-3 py-2.5 text-primary focus:border-[#10b981] focus:outline-none focus:ring-2 focus:ring-border-focus'

  return (
    <div className="space-y-4">
      <section className="tool-panel p-4 sm:p-5" aria-labelledby="line-sorter-controls-heading">
        <h2 id="line-sorter-controls-heading" className="mb-4 font-semibold text-primary">Sorting controls</h2>
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] md:items-end">
          <div>
            <label htmlFor="line-sorter-order" className="text-sm font-medium text-primary">Sort lines by</label>
            <select id="line-sorter-order" value={order} onChange={event => { setOrder(event.target.value); invalidateResult() }} className={selectClass}>
              {ORDER_CHOICES.map(choice => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
            </select>
          </div>
          <fieldset className="grid gap-x-4 gap-y-3 sm:grid-cols-3">
            <legend className="sr-only">Line cleanup options</legend>
            <label className="flex min-h-11 items-center gap-2 text-sm text-primary">
              <input type="checkbox" checked={unique} onChange={event => { setUnique(event.target.checked); invalidateResult() }} className={checkboxClass} />
              Remove duplicates
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm text-primary">
              <input type="checkbox" checked={trimWhitespace} onChange={event => { setTrimWhitespace(event.target.checked); invalidateResult() }} className={checkboxClass} />
              Trim whitespace
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm text-primary">
              <input type="checkbox" checked={ignoreEmpty} onChange={event => { setIgnoreEmpty(event.target.checked); invalidateResult() }} className={checkboxClass} />
              Drop empty lines
            </label>
          </fieldset>
        </div>
        <p className="mt-3 text-xs leading-5 text-secondary">Natural order compares digits inside names by value. Numeric mode sorts decimal-only lines first, then other lines naturally.</p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="tool-panel p-4 sm:p-5" aria-labelledby="line-sorter-input-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <label id="line-sorter-input-heading" htmlFor="line-sorter-input" className="text-sm font-semibold text-primary">Lines to sort</label>
            <button type="button" onClick={() => { setInput(tool.exampleInput); invalidateResult() }} className="min-h-9 rounded-lg px-2 text-xs font-medium text-secondary hover:bg-panel hover:text-primary focus:outline-none focus:ring-2 focus:ring-border-focus">Load example</button>
          </div>
          <textarea
            id="line-sorter-input"
            value={input}
            onChange={event => { setInput(event.target.value); invalidateResult() }}
            spellCheck={false}
            placeholder="Enter one item per line…"
            onKeyDown={event => {
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                event.preventDefault()
                process()
              }
            }}
            className="min-h-64 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#10b981] focus:outline-none focus:ring-2 focus:ring-border-focus"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-secondary" aria-live="polite">{input.length.toLocaleString()} characters · {countLines(input).toLocaleString()} lines · Ctrl/⌘ + Enter to sort</span>
            <button type="button" onClick={clearInput} className="min-h-9 rounded-lg px-2 text-xs text-secondary hover:bg-panel hover:text-primary focus:outline-none focus:ring-2 focus:ring-border-focus">Clear</button>
          </div>
        </section>

        <section className="tool-panel p-4 sm:p-5" aria-labelledby="line-sorter-output-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <label id="line-sorter-output-heading" htmlFor="line-sorter-output" className="text-sm font-semibold text-primary">Sorted lines</label>
            <span className="text-xs text-secondary" aria-live="polite">{hasResult ? `${countLines(output).toLocaleString()} lines` : 'Result appears here'}</span>
          </div>
          <textarea id="line-sorter-output" value={output} readOnly spellCheck={false} placeholder="Sorted output…" className="min-h-64 w-full resize-y rounded-xl border border-border bg-input-readonly p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:outline-none" />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={copyResult} disabled={!hasResult || !output} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className="fa-solid fa-copy" aria-hidden="true" />Copy</button>
            <button type="button" onClick={downloadResult} disabled={!hasResult || !output} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className="fa-solid fa-download" aria-hidden="true" />Download</button>
          </div>
        </section>
      </div>

      <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center">
        <button type="button" onClick={process} className="btn btn-primary min-h-11 w-full px-6 text-sm sm:w-auto"><i className="fa-solid fa-arrow-down-a-z" aria-hidden="true" />Sort lines</button>
        <span role="status" className="text-sm text-secondary">{feedback}</span>
      </div>
      {error && <p role="alert" className="rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}
      <p className="text-xs text-secondary">Your text stays in this browser. Sorting is performed locally.</p>
    </div>
  )
}
