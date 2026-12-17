'use client'

import { useState } from 'react'
import { run } from './logic'

const BASES = Array.from({ length: 35 }, (_, index) => index + 2)
const BASE_NAMES: Record<number, string> = { 2: 'Binary', 8: 'Octal', 10: 'Decimal', 16: 'Hexadecimal' }
const EXAMPLES = [
  { label: '255₁₀ → 16', value: '255', from: '10', to: '16' },
  { label: '0.625₁₀ → 2', value: '0.625', from: '10', to: '2' },
  { label: '−A.8₁₆ → 10', value: '-A.8', from: '16', to: '10' },
]

export default function Tool() {
  const [input, setInput] = useState('255')
  const [fromBase, setFromBase] = useState('10')
  const [toBase, setToBase] = useState('16')
  const [copied, setCopied] = useState(false)
  let output = ''
  let error = ''

  if (input.trim()) {
    try {
      output = run(input, { fromBase, toBase })
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Could not convert this number.'
    }
  }

  const truncated = output.endsWith('…')
  const canSwap = Boolean(output) && !truncated

  function loadExample(example: typeof EXAMPLES[number]) {
    setInput(example.value)
    setFromBase(example.from)
    setToBase(example.to)
    setCopied(false)
  }

  function swapBases() {
    if (!canSwap) return
    setInput(output)
    setFromBase(toBase)
    setToBase(fromBase)
    setCopied(false)
  }

  async function copyResult() {
    if (!output) return
    try {
      await navigator.clipboard.writeText(output)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="space-y-4">
      <section className="tool-panel p-4 sm:p-6" aria-labelledby="number-base-heading">
        <h2 id="number-base-heading" className="mb-5 text-base font-semibold text-primary">Convert a number</h2>
        <div className="grid items-end gap-4 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
          <div className="min-w-0">
            <label htmlFor="number-base-input" className="mb-2 block text-sm font-medium text-primary">Number</label>
            <input
              id="number-base-input"
              type="text"
              inputMode="text"
              autoCapitalize="off"
              autoComplete="off"
              spellCheck={false}
              maxLength={1_000}
              value={input}
              onChange={event => { setInput(event.target.value); setCopied(false) }}
              aria-describedby="number-base-hint"
              aria-invalid={Boolean(error)}
              placeholder="e.g. 255, 0.625, or -A.8"
              className="min-h-12 w-full rounded-xl border border-border bg-input px-4 font-mono text-base text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none focus:ring-2 focus:ring-[#595be7]/20"
            />
            <p id="number-base-hint" className="mt-2 text-xs leading-5 text-secondary">Use digits 0–9 and A–Z; use a period for a fractional part. Sign is optional.</p>
          </div>

          <div className="flex justify-center sm:pb-1">
            <button
              type="button"
              onClick={swapBases}
              disabled={!canSwap}
              aria-label="Swap input and output bases"
              title={truncated ? 'Cannot swap a truncated repeating fraction' : 'Swap input and output'}
              className="btn btn-outline min-h-11 min-w-11 justify-center px-3 text-sm disabled:cursor-not-allowed disabled:opacity-40"
            >
              <i className="fa-solid fa-arrow-right-arrow-left" aria-hidden="true" />
              <span className="sm:sr-only">Swap</span>
            </button>
          </div>

          <div className="grid min-w-0 grid-cols-2 gap-3">
            <div>
              <label htmlFor="number-base-from" className="mb-2 block text-sm font-medium text-primary">From base</label>
              <select id="number-base-from" value={fromBase} onChange={event => { setFromBase(event.target.value); setCopied(false) }} className="min-h-12 w-full rounded-xl border border-border bg-input px-3 text-sm text-primary focus:border-[#595be7] focus:outline-none focus:ring-2 focus:ring-[#595be7]/20">
                {BASES.map(base => <option key={base} value={base}>{base}{BASE_NAMES[base] ? ` · ${BASE_NAMES[base]}` : ''}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="number-base-to" className="mb-2 block text-sm font-medium text-primary">To base</label>
              <select id="number-base-to" value={toBase} onChange={event => { setToBase(event.target.value); setCopied(false) }} className="min-h-12 w-full rounded-xl border border-border bg-input px-3 text-sm text-primary focus:border-[#595be7] focus:outline-none focus:ring-2 focus:ring-[#595be7]/20">
                {BASES.map(base => <option key={base} value={base}>{base}{BASE_NAMES[base] ? ` · ${BASE_NAMES[base]}` : ''}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-border bg-input-readonly p-4 sm:p-5" aria-labelledby="number-base-result-label">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 id="number-base-result-label" className="text-sm font-medium text-secondary">Result in base {toBase}</h3>
            {output && <span className="text-xs text-secondary" aria-live="polite">{truncated ? 'Repeating expansion, truncated' : 'Exact'}</span>}
          </div>
          <output aria-label={`Converted number in base ${toBase}`} aria-live="polite" className="block min-h-10 break-all font-mono text-xl font-semibold leading-relaxed text-primary sm:text-2xl">
            {output || (error ? '—' : 'Enter a number to see the result')}
          </output>
          {truncated && <p className="mt-2 text-xs leading-5 text-secondary">The fractional expansion repeats; 128 digits are shown, followed by an ellipsis.</p>}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => void copyResult()} disabled={!output} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40">
              <i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied ? 'Copied' : 'Copy result'}
            </button>
            <button type="button" onClick={() => { setInput(''); setCopied(false) }} disabled={!input} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40">Clear</button>
          </div>
        </div>

        {error && <p role="alert" className="mt-4 rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}
      </section>

      <section className="tool-panel p-4 sm:p-5" aria-labelledby="number-base-examples-heading">
        <h2 id="number-base-examples-heading" className="mb-3 text-sm font-semibold text-primary">Try an example</h2>
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map(example => <button key={example.label} type="button" onClick={() => loadExample(example)} className="btn btn-outline min-h-10 text-sm">{example.label}</button>)}
        </div>
        <p className="mt-3 text-xs leading-5 text-secondary">Conversions are calculated locally with exact integer arithmetic. Fractions that do not terminate in the target base are marked with an ellipsis.</p>
      </section>
    </div>
  )
}
