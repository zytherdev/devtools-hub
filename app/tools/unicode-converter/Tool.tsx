'use client'

import { useState } from 'react'
import { tool } from './definition'
import { run } from './logic'

type Operation = 'encode' | 'decode'
type Format = 'codepoint' | 'utf8' | 'utf16' | 'javascript' | 'html'

const FORMAT_OPTIONS: { value: Format; label: string; hint: string }[] = [
  { value: 'codepoint', label: 'Unicode code points', hint: 'U+0041 U+1F331' },
  { value: 'utf8', label: 'UTF-8 bytes', hint: '41 F0 9F 8C B1' },
  { value: 'utf16', label: 'UTF-16 code units', hint: '0041 D83C DFB1' },
  { value: 'javascript', label: 'JavaScript escapes', hint: '\\u0041\\uD83C\\uDFB1' },
  { value: 'html', label: 'HTML numeric references', hint: '&#x41; &#x1F331;' },
]

export default function Tool() {
  const [operation, setOperation] = useState<Operation>('encode')
  const [format, setFormat] = useState<Format>('codepoint')
  const [input, setInput] = useState('')
  const [output, setOutput] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const selectedFormat = FORMAT_OPTIONS.find(option => option.value === format)!

  function clearResult() {
    setOutput(null)
    setError('')
    setCopied(false)
  }

  function convert() {
    setError('')
    setCopied(false)
    try {
      setOutput(run(input, { operation, format }))
    } catch (cause) {
      setOutput(null)
      setError(cause instanceof Error ? cause.message : 'Could not convert this Unicode input.')
    }
  }

  async function copyResult() {
    if (output === null) return
    try {
      await navigator.clipboard.writeText(output)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setError('Clipboard access was denied by this browser.')
    }
  }

  function updateOperation(next: Operation) {
    setOperation(next)
    clearResult()
  }

  return (
    <div>
      <section className="tool-panel p-4 sm:p-5" aria-labelledby="unicode-converter-title">
        <h2 id="unicode-converter-title" className="mb-4 text-sm font-semibold text-primary">Unicode conversion</h2>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-primary">Operation</legend>
          <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Conversion operation">
            {(['encode', 'decode'] as const).map(value => (
              <button
                key={value}
                type="button"
                onClick={() => updateOperation(value)}
                aria-pressed={operation === value}
                className={`btn min-h-11 px-4 text-sm ${operation === value ? 'btn-primary' : 'btn-outline'}`}
              >
                {value === 'encode' ? 'Text to Unicode' : 'Unicode to text'}
              </button>
            ))}
          </div>
        </fieldset>

        <label htmlFor="unicode-format" className="mb-2 block text-sm font-medium text-primary">Representation</label>
        <div className="grid gap-2 sm:grid-cols-[minmax(12rem,1fr)_minmax(0,2fr)] sm:items-center">
          <select
            id="unicode-format"
            value={format}
            onChange={event => { setFormat(event.target.value as Format); clearResult() }}
            className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary focus:border-[#595be7] focus:outline-none focus:ring-2 focus:ring-[#595be7]/30"
          >
            {FORMAT_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
          <p className="text-xs text-secondary">{operation === 'encode' ? 'Example output' : 'Expected input'}: <code className="break-all font-mono">{selectedFormat.hint}</code></p>
        </div>

        <label htmlFor="unicode-input" className="mb-2 mt-5 block text-sm font-semibold text-primary">
          {operation === 'encode' ? 'Text to convert' : `${selectedFormat.label} to decode`}
        </label>
        <textarea
          id="unicode-input"
          value={input}
          onChange={event => { setInput(event.target.value); clearResult() }}
          onKeyDown={event => {
            if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
              event.preventDefault()
              convert()
            }
          }}
          spellCheck={false}
          aria-describedby="unicode-input-hint unicode-feedback"
          placeholder={operation === 'encode' ? 'Type or paste text, including emoji…' : `Paste ${selectedFormat.label.toLowerCase()} here…`}
          className="min-h-40 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none"
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-secondary">
          <span>{input.length.toLocaleString()} UTF-16 code units · Ctrl/⌘ + Enter to convert</span>
          <button type="button" onClick={() => { setInput(tool.exampleInput); clearResult() }} className="min-h-8 font-medium hover:text-primary">Load sample</button>
        </div>
        <p id="unicode-input-hint" className="mt-2 text-xs text-secondary">
          {format === 'html'
            ? 'HTML references use hexadecimal form (&#xHEX;) when encoding; decoding accepts hexadecimal and decimal numeric references separated by spaces or commas.'
            : 'Supplementary characters such as emoji are handled as complete Unicode code points; malformed surrogate sequences are rejected.'}
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={convert} className="btn btn-primary min-h-11 px-5 text-sm"><i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />{operation === 'encode' ? 'Convert to Unicode' : 'Decode to text'}</button>
          <button type="button" onClick={() => { setInput(''); clearResult() }} className="btn btn-outline min-h-11 px-4 text-sm"><i className="fa-solid fa-eraser" aria-hidden="true" />Clear</button>
        </div>
      </section>

      <p id="unicode-feedback" role={error ? 'alert' : 'status'} aria-live="polite" className={`mt-3 min-h-6 text-sm ${error ? 'text-red-600 dark:text-red-300' : 'text-secondary'}`}>
        {error || 'Conversion runs locally in your browser.'}
      </p>

      {output !== null && (
        <section className="tool-panel mt-3 p-4 sm:p-5" aria-labelledby="unicode-result-title">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 id="unicode-result-title" className="text-sm font-semibold text-primary">{operation === 'encode' ? 'Unicode representation' : 'Decoded text'}</h2>
            <span className="text-xs text-secondary" aria-live="polite">{output.length.toLocaleString()} UTF-16 code units</span>
          </div>
          <textarea
            aria-label="Conversion result"
            value={output}
            readOnly
            spellCheck={false}
            className="min-h-36 w-full resize-y rounded-xl border border-border bg-input-readonly p-4 font-mono text-sm leading-6 text-primary focus:outline-none"
          />
          <button type="button" onClick={copyResult} className="btn btn-outline mt-3 min-h-11 px-4 text-sm"><i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied ? 'Copied' : 'Copy result'}</button>
        </section>
      )}
    </div>
  )
}
