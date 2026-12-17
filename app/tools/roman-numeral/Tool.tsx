'use client'

import { useState } from 'react'
import { tool } from './definition'
import { run } from './logic'

const MODE_CHOICES = [
  { value: 'arabic-to-roman', label: 'Numbers → Roman numerals' },
  { value: 'roman-to-arabic', label: 'Roman numerals → numbers' },
]

export default function Tool() {
  const [input, setInput] = useState('')
  const [mode, setMode] = useState(tool.defaultOptions.mode)
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [hasResult, setHasResult] = useState(false)

  function clearResult() {
    setOutput('')
    setError('')
    setFeedback('')
    setHasResult(false)
  }

  function convert() {
    clearResult()
    try {
      setOutput(run(input, { mode }))
      setHasResult(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not convert these values.')
    }
  }

  async function copyResult() {
    if (!hasResult || !output) return
    try {
      await navigator.clipboard.writeText(output)
      setFeedback('Results copied.')
    } catch {
      setError('Clipboard access was denied by this browser.')
    }
  }

  function changeInput(value: string) {
    setInput(value)
    clearResult()
  }

  const selectLabel = MODE_CHOICES.find(choice => choice.value === mode)?.label ?? MODE_CHOICES[0].label
  const valueCount = input.trim() ? input.trim().split(/[\s,;]+/).length : 0

  return (
    <div className="space-y-4">
      <section className="tool-panel p-4 sm:p-5" aria-labelledby="roman-mode-heading">
        <h2 id="roman-mode-heading" className="mb-3 font-semibold text-primary">Conversion direction</h2>
        <label htmlFor="roman-mode" className="text-sm font-medium text-primary">Convert</label>
        <select
          id="roman-mode"
          value={mode}
          onChange={event => { setMode(event.target.value); clearResult() }}
          className="mt-1 min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2.5 text-primary focus:border-[#8b5cf6] focus:outline-none focus:ring-2 focus:ring-border-focus sm:max-w-md"
        >
          {MODE_CHOICES.map(choice => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
        </select>
        <p className="mt-2 text-xs leading-5 text-secondary">Classic canonical notation, values 1–3,999. Convert up to 100 values at once.</p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="tool-panel min-w-0 p-4 sm:p-5" aria-labelledby="roman-input-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <label id="roman-input-heading" htmlFor="roman-input" className="text-sm font-semibold text-primary">{mode === 'arabic-to-roman' ? 'Numbers to convert' : 'Roman numerals to convert'}</label>
            <button type="button" onClick={() => changeInput(mode === 'arabic-to-roman' ? '5, 20, 2025' : 'V, XX, MMXXV')} className="min-h-9 rounded-lg px-2 text-xs font-medium text-secondary hover:bg-panel hover:text-primary focus:outline-none focus:ring-2 focus:ring-border-focus">Load example</button>
          </div>
          <textarea
            id="roman-input"
            value={input}
            onChange={event => changeInput(event.target.value)}
            spellCheck={false}
            aria-describedby="roman-input-help"
            placeholder={mode === 'arabic-to-roman' ? 'For example: 5, 20, 2025' : 'For example: V, XX, MMXXV'}
            onKeyDown={event => {
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                event.preventDefault()
                convert()
              }
            }}
            className="min-h-48 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#8b5cf6] focus:outline-none focus:ring-2 focus:ring-border-focus"
          />
          <p id="roman-input-help" className="mt-2 text-xs leading-5 text-secondary">Separate values with spaces, commas, semicolons, or new lines. Lowercase Roman letters are accepted.</p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-secondary" aria-live="polite">{valueCount} {valueCount === 1 ? 'value' : 'values'} · Ctrl/⌘ + Enter to convert</span>
            <button type="button" onClick={() => changeInput('')} className="min-h-9 rounded-lg px-2 text-xs text-secondary hover:bg-panel hover:text-primary focus:outline-none focus:ring-2 focus:ring-border-focus">Clear</button>
          </div>
        </section>

        <section className="tool-panel min-w-0 p-4 sm:p-5" aria-labelledby="roman-output-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <label id="roman-output-heading" htmlFor="roman-output" className="text-sm font-semibold text-primary">{mode === 'arabic-to-roman' ? 'Roman numeral results' : 'Number results'}</label>
            <span className="text-xs text-secondary" aria-live="polite">{hasResult ? `${output.split('\n').length} ${output.includes('\n') ? 'results' : 'result'}` : 'Results appear here'}</span>
          </div>
          <textarea id="roman-output" value={output} readOnly spellCheck={false} placeholder="Converted values appear in the same order…" className="min-h-48 w-full resize-y rounded-xl border border-border bg-input-readonly p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:outline-none" />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => void copyResult()} disabled={!hasResult || !output} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className="fa-solid fa-copy" aria-hidden="true" />Copy results</button>
            <span role="status" aria-live="polite" className="text-sm text-secondary">{feedback}</span>
          </div>
        </section>
      </div>

      <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center">
        <button type="button" onClick={convert} className="btn btn-primary min-h-11 w-full px-6 text-sm sm:w-auto"><i className="fa-solid fa-arrow-right-arrow-left" aria-hidden="true" />Convert values</button>
        <span className="text-sm text-secondary">{selectLabel}</span>
      </div>
      {error && <p role="alert" className="rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}
      <p className="text-xs text-secondary">Conversion runs locally in your browser. Each output line matches the corresponding input value.</p>
    </div>
  )
}
