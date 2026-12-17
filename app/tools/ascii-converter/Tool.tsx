'use client'

import { useState } from 'react'
import { tool } from './definition'
import { DEFAULT_BASE, DEFAULT_BINARY_WIDTH, DEFAULT_MODE, run } from './logic'

type Mode = 'text-to-codes' | 'codes-to-text'
type Base = 'decimal' | 'hex' | 'binary'
type BinaryWidth = '7' | '8'

const inputExamples: Record<Mode, string> = {
  'text-to-codes': tool.exampleInput,
  'codes-to-text': '65 83 67 73 73',
}

const formatLabels: Record<Base, string> = {
  decimal: 'Decimal',
  hex: 'Hexadecimal',
  binary: 'Binary',
}

export default function Tool() {
  const [mode, setMode] = useState<Mode>(DEFAULT_MODE)
  const [base, setBase] = useState<Base>(DEFAULT_BASE)
  const [binaryWidth, setBinaryWidth] = useState<BinaryWidth>(DEFAULT_BINARY_WIDTH)
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  function convert() {
    setError('')
    setCopied(false)
    try {
      setOutput(run(input, { mode, base, binaryWidth }))
    } catch (cause) {
      setOutput('')
      setError(cause instanceof Error ? cause.message : 'Could not convert this input.')
    }
  }

  function clear() {
    setInput('')
    setOutput('')
    setError('')
    setCopied(false)
  }

  function updateInput(value: string) {
    setInput(value)
    setOutput('')
    setError('')
    setCopied(false)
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

  return (
    <div>
      <section className="tool-panel p-4 sm:p-5">
        <fieldset>
          <legend className="mb-3 text-sm font-semibold text-primary">Conversion direction</legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="group" aria-label="Conversion direction">
            {([
              ['text-to-codes', 'Text → ASCII codes'],
              ['codes-to-text', 'ASCII codes → text'],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={mode === value}
                onClick={() => { setMode(value); setOutput(''); setError(''); setCopied(false) }}
                className={`min-h-11 rounded-xl border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#595be7] ${mode === value ? 'border-[#595be7] bg-[#595be7]/10 text-primary' : 'border-border bg-input text-secondary hover:text-primary'}`}
              >{label}</button>
            ))}
          </div>
        </fieldset>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="ascii-base" className="mb-1.5 block text-sm font-medium text-primary">Number format</label>
            <select id="ascii-base" value={base} onChange={event => { setBase(event.target.value as Base); setOutput(''); setError(''); setCopied(false) }} className="min-h-11 w-full rounded-xl border border-border bg-input px-3 text-sm text-primary focus:border-[#595be7] focus:outline-none">
              {(Object.keys(formatLabels) as Base[]).map(value => <option key={value} value={value}>{formatLabels[value]}</option>)}
            </select>
          </div>
          {base === 'binary' && mode === 'text-to-codes' && (
            <div>
              <label htmlFor="ascii-binary-width" className="mb-1.5 block text-sm font-medium text-primary">Bits per code</label>
              <select id="ascii-binary-width" value={binaryWidth} onChange={event => { setBinaryWidth(event.target.value as BinaryWidth); setOutput(''); setCopied(false) }} className="min-h-11 w-full rounded-xl border border-border bg-input px-3 text-sm text-primary focus:border-[#595be7] focus:outline-none">
                <option value="7">7 bits (standard ASCII)</option>
                <option value="8">8 bits (byte groups)</option>
              </select>
              <p className="mt-1 text-xs text-secondary">Eight-bit output only adds a leading zero; the ASCII range remains 0–127.</p>
            </div>
          )}
        </div>
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="tool-panel p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <label htmlFor="ascii-input" className="text-sm font-semibold text-primary">{mode === 'text-to-codes' ? 'ASCII text' : `${formatLabels[base]} codes`}</label>
            <button type="button" onClick={() => { updateInput(inputExamples[mode]); setOutput('') }} className="text-xs font-medium text-secondary hover:text-primary">Load example</button>
          </div>
          <textarea
            id="ascii-input"
            value={input}
            onChange={event => updateInput(event.target.value)}
            spellCheck={false}
            aria-describedby="ascii-input-help"
            placeholder={mode === 'text-to-codes' ? 'Type or paste ASCII text…' : 'Paste numeric values separated by spaces or newlines…'}
            onKeyDown={event => {
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                event.preventDefault()
                convert()
              }
            }}
            className="min-h-56 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none"
          />
          <p id="ascii-input-help" className="mt-2 text-xs text-secondary">{mode === 'text-to-codes' ? 'Only 7-bit ASCII characters (values 0–127) are accepted.' : 'Enter numeric codes separated by whitespace; each value must be 0–127.'}</p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-secondary">{input.length.toLocaleString()} characters · Ctrl/⌘ + Enter to convert</span>
            <button type="button" onClick={clear} className="text-xs text-secondary hover:text-primary">Clear</button>
          </div>
        </section>

        <section className="tool-panel p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <label htmlFor="ascii-output" className="text-sm font-semibold text-primary">{mode === 'text-to-codes' ? `${formatLabels[base]} codes` : 'Decoded text'}</label>
            <span className="text-xs text-secondary">{output.length ? `${output.length.toLocaleString()} characters` : 'Result'}</span>
          </div>
          <textarea id="ascii-output" value={output} readOnly spellCheck={false} aria-label="ASCII conversion result" placeholder="Your result will appear here…" className="min-h-56 w-full resize-y rounded-xl border border-border bg-input-readonly p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:outline-none" />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={copyOutput} disabled={!output} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied ? 'Copied' : 'Copy result'}</button>
            <button type="button" onClick={convert} className="btn btn-primary min-h-10 px-5 text-sm"><i className="fa-solid fa-right-left" aria-hidden="true" />Convert</button>
          </div>
        </section>
      </div>

      {error && <p role="alert" className="mt-4 rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}
      <p className="mt-4 text-xs text-secondary">Conversion runs locally in your browser. Standard ASCII uses 7 bits; control characters are preserved literally.</p>
    </div>
  )
}
