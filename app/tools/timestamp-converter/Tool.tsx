'use client'

import { useState } from 'react'
import { runTool } from '@/app/lib/tools/toolEngine'
import { tool } from './definition'

type Mode = 'iso-to-epoch' | 'epoch-to-iso'
type Unit = 'seconds' | 'milliseconds' | 'microseconds' | 'nanoseconds'
type Result = {
  iso: string
  unixSeconds: number
  unixMilliseconds: number
  unixMicroseconds: string
  unixNanoseconds: string
}

const units: { value: Unit; label: string }[] = [
  { value: 'seconds', label: 'Seconds (s)' },
  { value: 'milliseconds', label: 'Milliseconds (ms)' },
  { value: 'microseconds', label: 'Microseconds (µs)' },
  { value: 'nanoseconds', label: 'Nanoseconds (ns)' },
]

export default function Tool() {
  const [mode, setMode] = useState<Mode>('iso-to-epoch')
  const [unit, setUnit] = useState<Unit>('seconds')
  const [input, setInput] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState('')
  const [busy, setBusy] = useState(false)

  function clearResult() {
    setResult(null)
    setError('')
    setCopied('')
  }

  function changeMode(nextMode: Mode) {
    setMode(nextMode)
    setInput('')
    clearResult()
  }

  async function convert() {
    setError('')
    setCopied('')
    if (!input.trim()) {
      setError(mode === 'iso-to-epoch' ? 'Enter an ISO date and time to convert.' : 'Enter a Unix timestamp to convert.')
      setResult(null)
      return
    }

    setBusy(true)
    try {
      const output = mode === 'epoch-to-iso'
        ? await runTool(tool.id, input.trim(), { mode, unit })
        : await runTool(tool.id, input.trim(), { mode })
      setResult(JSON.parse(output) as Result)
    } catch (cause) {
      setResult(null)
      setError(cause instanceof Error ? cause.message : 'Could not convert this value.')
    } finally {
      setBusy(false)
    }
  }

  async function copyValue(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(label)
      window.setTimeout(() => setCopied(''), 1500)
    } catch {
      setError('Clipboard access was denied by this browser.')
    }
  }

  const inputLabel = mode === 'iso-to-epoch' ? 'ISO 8601 date and time' : `Unix timestamp (${units.find(item => item.value === unit)?.label})`

  return (
    <div className="space-y-4">
      <section className="tool-panel p-4 sm:p-5" aria-labelledby="timestamp-direction-heading">
        <h2 id="timestamp-direction-heading" className="mb-3 text-sm font-semibold text-primary">Choose a conversion</h2>
        <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Conversion direction">
          <button type="button" aria-pressed={mode === 'iso-to-epoch'} onClick={() => changeMode('iso-to-epoch')} className={`min-h-11 rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${mode === 'iso-to-epoch' ? 'border-[#595be7] bg-[#595be7]/10 text-primary' : 'border-border bg-input text-secondary hover:text-primary'}`}>
            <i className="fa-solid fa-calendar-days mr-2" aria-hidden="true" />Date → timestamp
          </button>
          <button type="button" aria-pressed={mode === 'epoch-to-iso'} onClick={() => changeMode('epoch-to-iso')} className={`min-h-11 rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${mode === 'epoch-to-iso' ? 'border-[#595be7] bg-[#595be7]/10 text-primary' : 'border-border bg-input text-secondary hover:text-primary'}`}>
            <i className="fa-solid fa-arrow-right-arrow-left mr-2" aria-hidden="true" />Timestamp → date
          </button>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-[minmax(0,1fr)_15rem] sm:items-end">
          <div className="min-w-0">
            <label htmlFor="timestamp-value" className="mb-1.5 block text-sm font-semibold text-primary">{inputLabel}</label>
            <input
              id="timestamp-value"
              type="text"
              inputMode={mode === 'epoch-to-iso' ? 'numeric' : 'text'}
              autoComplete="off"
              spellCheck={false}
              value={input}
              onChange={event => { setInput(event.target.value); clearResult() }}
              onKeyDown={event => { if (event.key === 'Enter') void convert() }}
              placeholder={mode === 'iso-to-epoch' ? '2026-01-01T12:30:00.123456789Z' : 'e.g. 1767225600'}
              className="min-h-12 w-full rounded-xl border border-border bg-input px-4 font-mono text-sm text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none"
            />
            <p className="mt-2 text-xs leading-5 text-secondary">
              {mode === 'iso-to-epoch' ? 'Include Z or an explicit UTC offset (±HH:MM). Up to 9 fractional digits are preserved.' : 'Enter a whole number; negative timestamps are supported.'}
            </p>
          </div>

          {mode === 'epoch-to-iso' ? (
            <div>
              <label htmlFor="timestamp-unit" className="mb-1.5 block text-sm font-semibold text-primary">Input unit</label>
              <select id="timestamp-unit" value={unit} onChange={event => { setUnit(event.target.value as Unit); clearResult() }} className="min-h-12 w-full rounded-xl border border-border bg-input px-3 text-sm text-primary focus:border-[#595be7] focus:outline-none">
                {units.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </div>
          ) : <div className="hidden sm:block" aria-hidden="true" />}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => { setInput(mode === 'iso-to-epoch' ? '2026-01-01T00:00:00Z' : '1767225600'); clearResult() }} className="btn btn-outline min-h-10 text-sm">Load example</button>
          <button type="button" onClick={() => { setInput(''); clearResult() }} disabled={!input && !result && !error} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40">Clear</button>
          <button type="button" onClick={() => void convert()} disabled={busy} className="btn btn-primary min-h-10 px-5 text-sm disabled:opacity-60">
            <i className={`fa-solid ${busy ? 'fa-spinner fa-spin' : 'fa-right-left'}`} aria-hidden="true" />{busy ? 'Converting…' : 'Convert'}
          </button>
        </div>
      </section>

      {error && <p role="alert" className="rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}

      <section className="tool-panel p-4 sm:p-5" aria-labelledby="timestamp-results-heading" aria-live="polite">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 id="timestamp-results-heading" className="text-sm font-semibold text-primary">Converted values</h2>
          <span className="text-xs text-secondary">{result ? 'UTC · exact timestamp units' : 'Results appear here after conversion'}</span>
        </div>
        {result ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <ResultValue label="ISO 8601 (UTC)" value={result.iso} onCopy={copyValue} copied={copied} wide />
            <ResultValue label="Unix seconds (s)" value={String(result.unixSeconds)} onCopy={copyValue} copied={copied} />
            <ResultValue label="Unix milliseconds (ms)" value={String(result.unixMilliseconds)} onCopy={copyValue} copied={copied} />
            <ResultValue label="Unix microseconds (µs)" value={result.unixMicroseconds} onCopy={copyValue} copied={copied} />
            <ResultValue label="Unix nanoseconds (ns)" value={result.unixNanoseconds} onCopy={copyValue} copied={copied} wide />
          </div>
        ) : <p className="rounded-xl border border-border bg-input-readonly px-4 py-6 text-center text-sm text-secondary">Enter a date or timestamp above to see its equivalent values.</p>}
      </section>
      <p className="text-center text-xs text-secondary">Conversions run locally in your browser. Seconds through nanoseconds are supported.</p>
    </div>
  )
}

function ResultValue({ label, value, onCopy, copied, wide = false }: { label: string; value: string; onCopy: (label: string, value: string) => void; copied: string; wide?: boolean }) {
  return (
    <div className={`min-w-0 rounded-xl border border-border bg-input-readonly p-3 ${wide ? 'sm:col-span-2' : ''}`}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-secondary">{label}</span>
        <button type="button" onClick={() => void onCopy(label, value)} className="min-h-8 shrink-0 rounded-md px-2 text-xs text-secondary hover:bg-panel hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#595be7]" aria-label={`Copy ${label}`}>
          <i className={`fa-solid ${copied === label ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" /> <span>{copied === label ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <code className="block break-all font-mono text-sm leading-6 text-primary">{value}</code>
    </div>
  )
}
