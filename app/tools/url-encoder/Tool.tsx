'use client'

import { useState } from 'react'
import { tool } from './definition'
import { run } from './logic'

const focusClass = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus'
const inputClass = 'min-h-56 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#595be7]'

export default function Tool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [operation, setOperation] = useState<'encode' | 'decode'>('encode')
  const [encoding, setEncoding] = useState<'component' | 'form'>('component')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  function transform() {
    setCopied(false)
    try {
      setOutput(run(input, { operation, encoding }))
      setError('')
    } catch (cause) {
      setOutput('')
      setError(cause instanceof Error ? cause.message : 'Could not process this URL value.')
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

  function updateInput(value: string) {
    setInput(value)
    setOutput('')
    setError('')
    setCopied(false)
  }

  const operationLabel = operation === 'encode' ? 'Encoded value' : 'Decoded value'

  return (
    <div className="min-w-0 space-y-4">
      <section className="tool-panel p-4 sm:p-5" aria-labelledby="url-encoder-controls-heading">
        <div className="grid gap-5 sm:grid-cols-2">
          <fieldset>
            <legend id="url-encoder-controls-heading" className="mb-2 text-sm font-semibold text-primary">Action</legend>
            <div className="flex flex-wrap gap-2">
              {(['encode', 'decode'] as const).map(value => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={operation === value}
                  onClick={() => { setOperation(value); setOutput(''); setError(''); setCopied(false) }}
                  className={`min-h-11 rounded-lg border px-4 py-2 text-sm font-medium capitalize transition hover:bg-hover ${focusClass} ${operation === value ? 'border-[#595be7] bg-[#595be7]/10 text-primary' : 'border-border text-secondary'}`}
                >
                  {value}
                </button>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="url-encoder-format" className="mb-2 block text-sm font-semibold text-primary">Value format</label>
            <select
              id="url-encoder-format"
              value={encoding}
              onChange={event => { setEncoding(event.target.value as 'component' | 'form'); setOutput(''); setError(''); setCopied(false) }}
              className={`min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary ${focusClass}`}
            >
              <option value="component">URI component (spaces as %20)</option>
              <option value="form">Form field value (spaces as +)</option>
            </select>
            <p className="mt-1.5 text-xs leading-5 text-secondary">
              {encoding === 'component'
                ? 'For a single path, query, or fragment value; literal + characters are preserved when decoding.'
                : 'For one application/x-www-form-urlencoded field value; + decodes to a space.'}
            </p>
          </div>
        </div>
      </section>

      <form
        className="grid min-w-0 gap-4 lg:grid-cols-2"
        onSubmit={event => { event.preventDefault(); transform() }}
      >
        <section className="tool-panel min-w-0 p-4 sm:p-5" aria-labelledby="url-input-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <label id="url-input-heading" htmlFor="url-encoder-input" className="text-sm font-semibold text-primary">{operation === 'encode' ? 'Text to encode' : 'Encoded value to decode'}</label>
            <button type="button" onClick={() => updateInput(tool.exampleInput)} className={`rounded px-2 py-1 text-xs font-medium text-secondary hover:text-primary ${focusClass}`}>Load example</button>
          </div>
          <textarea
            id="url-encoder-input"
            value={input}
            onChange={event => updateInput(event.target.value)}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            aria-describedby="url-input-help"
            placeholder={operation === 'encode' ? 'Type text, spaces, Unicode, and reserved characters…' : 'Paste a percent-encoded component…'}
            className={inputClass}
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <span id="url-input-help" className="text-xs text-secondary" aria-live="polite">{input.length.toLocaleString()} characters · processed locally</span>
            <button type="button" onClick={() => updateInput('')} className={`rounded px-2 py-1 text-xs text-secondary hover:text-primary ${focusClass}`}>Clear input</button>
          </div>
        </section>

        <section className="tool-panel min-w-0 p-4 sm:p-5" aria-labelledby="url-output-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <label id="url-output-heading" htmlFor="url-encoder-output" className="text-sm font-semibold text-primary">{operationLabel}</label>
            <span className="text-xs text-secondary" aria-live="polite">{output.length ? `${output.length.toLocaleString()} characters` : 'Result appears here'}</span>
          </div>
          <textarea
            id="url-encoder-output"
            value={output}
            readOnly
            spellCheck={false}
            placeholder="Your result will appear here…"
            className={`${inputClass} bg-input-readonly`}
          />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="submit" className={`btn btn-primary min-h-11 px-5 text-sm ${focusClass}`}>{operation === 'encode' ? 'Encode value' : 'Decode value'}</button>
            <button type="button" onClick={() => void copyOutput()} disabled={!output} className={`btn btn-outline min-h-11 text-sm disabled:cursor-not-allowed disabled:opacity-40 ${focusClass}`}>
              <i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied ? 'Copied' : 'Copy result'}
            </button>
          </div>
        </section>
      </form>

      {error && <p role="alert" className="rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
      <p role="status" aria-live="polite" className="text-xs text-secondary">This tool handles one value only; it does not parse or normalize a complete URL or query string.</p>
    </div>
  )
}
