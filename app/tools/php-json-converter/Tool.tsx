'use client'

import { useState } from 'react'
import { run } from './logic'
import { tool } from './definition'

type Direction = 'php-to-json' | 'json-to-php'

const EXAMPLES: Record<Direction, string> = {
  'php-to-json': 'array("name" => "Ada", "active" => true, "roles" => array("editor", "admin"))',
  'json-to-php': '{\n  "name": "Ada",\n  "active": true,\n  "roles": ["editor", "admin"]\n}',
}

export default function Tool() {
  const [direction, setDirection] = useState<Direction>('php-to-json')
  const [format, setFormat] = useState('auto')
  const [indent, setIndent] = useState('2')
  const [forceObject, setForceObject] = useState(false)
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  const inputName = direction === 'php-to-json' ? 'PHP input' : 'JSON input'
  const outputName = direction === 'php-to-json' ? 'JSON output' : 'PHP output'

  function process() {
    if (busy) return
    setError('')
    setCopied(false)
    setBusy(true)
    window.setTimeout(() => {
      try {
        setOutput(run(input, { direction, format, indent, forceObject: forceObject ? 'true' : 'false' }))
      } catch (cause) {
        setOutput('')
        setError(cause instanceof Error ? cause.message : 'Could not convert this input.')
      } finally {
        setBusy(false)
      }
    }, 0)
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

  function downloadOutput() {
    if (!output) return
    const extension = direction === 'php-to-json' ? 'json' : 'php'
    const mime = direction === 'php-to-json' ? 'application/json;charset=utf-8' : 'text/plain;charset=utf-8'
    const url = URL.createObjectURL(new Blob([output], { type: mime }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${tool.id}.${extension}`
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  function clear() {
    setInput('')
    setOutput('')
    setError('')
    setCopied(false)
  }

  return (
    <div>
      <div className="tool-panel mb-4 grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
        <div>
          <label htmlFor="php-json-direction" className="mb-1.5 block text-sm font-semibold text-primary">Conversion direction</label>
          <select
            id="php-json-direction"
            value={direction}
            onChange={event => {
              setDirection(event.target.value as Direction)
              setInput('')
              setOutput('')
              setError('')
            }}
            className="w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-primary focus:border-[#595be7] focus:outline-none"
          >
            <option value="php-to-json">PHP array / serialized data → JSON</option>
            <option value="json-to-php">JSON → PHP array literal</option>
          </select>
        </div>
        {direction === 'php-to-json' && (
          <div>
            <label htmlFor="php-json-format" className="mb-1.5 block text-sm font-semibold text-primary">PHP input format</label>
            <select
              id="php-json-format"
              value={format}
              onChange={event => setFormat(event.target.value)}
              className="w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-primary focus:border-[#595be7] focus:outline-none"
            >
              <option value="auto">Detect automatically</option>
              <option value="array">PHP array literal</option>
              <option value="serialized">PHP serialized data</option>
            </select>
          </div>
        )}
        {direction === 'php-to-json' && (
          <label htmlFor="php-json-force-object" className="sm:col-span-2 flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-input px-3 py-3 text-sm text-primary">
            <input
              id="php-json-force-object"
              type="checkbox"
              checked={forceObject}
              onChange={event => setForceObject(event.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#595be7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#595be7]"
            />
            <span>
              <span className="block font-semibold">Force JSON objects (PHP JSON_FORCE_OBJECT)</span>
              <span className="mt-0.5 block text-xs text-secondary">Convert every PHP array to an object, including numeric lists and empty arrays.</span>
            </span>
          </label>
        )}
        <div className={direction === 'php-to-json' ? 'sm:col-span-2' : ''}>
          <label htmlFor="php-json-indent" className="mb-1.5 block text-sm font-semibold text-primary">Output indentation</label>
          <select
            id="php-json-indent"
            value={indent}
            onChange={event => setIndent(event.target.value)}
            className="w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-primary focus:border-[#595be7] focus:outline-none sm:max-w-xs"
          >
            <option value="0">Compact</option>
            <option value="2">2 spaces</option>
            <option value="4">4 spaces</option>
            <option value="8">8 spaces</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="tool-panel p-4 sm:p-5" aria-labelledby="php-json-input-label">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <label id="php-json-input-label" htmlFor="php-json-input" className="text-sm font-semibold text-primary">{inputName}</label>
            <button type="button" onClick={() => { setInput(EXAMPLES[direction]); setOutput(''); setError('') }} className="text-xs font-medium text-secondary hover:text-primary">Load example</button>
          </div>
          <textarea
            id="php-json-input"
            value={input}
            onChange={event => { setInput(event.target.value); setError('') }}
            spellCheck={false}
            placeholder={`Paste ${inputName.toLowerCase()} here…`}
            onKeyDown={event => {
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                event.preventDefault()
                process()
              }
            }}
            className="min-h-72 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-secondary">{input.length.toLocaleString()} characters · up to 2,000,000 · Ctrl/⌘ + Enter to run</span>
            <button type="button" onClick={clear} className="text-xs text-secondary hover:text-primary">Clear</button>
          </div>
        </section>

        <section className="tool-panel p-4 sm:p-5" aria-labelledby="php-json-output-label">
          <div className="mb-3 flex items-center justify-between gap-3">
            <label id="php-json-output-label" htmlFor="php-json-output" className="text-sm font-semibold text-primary">{outputName}</label>
            <span className="text-xs text-secondary" aria-live="polite">{output.length ? `${output.length.toLocaleString()} chars` : 'Ready'}</span>
          </div>
          <textarea id="php-json-output" value={output} readOnly spellCheck={false} placeholder="Your converted result will appear here…" className="min-h-72 w-full resize-y rounded-xl border border-border bg-input-readonly p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:outline-none" />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={copyOutput} disabled={!output} className="btn btn-outline text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied ? 'Copied' : 'Copy'}</button>
            <button type="button" onClick={downloadOutput} disabled={!output} className="btn btn-outline text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className="fa-solid fa-download" aria-hidden="true" />Download {direction === 'php-to-json' ? '.json' : '.php'}</button>
          </div>
        </section>
      </div>

      <div className="mt-4 flex flex-col items-stretch justify-end gap-2 sm:flex-row sm:items-center">
        <p className="text-center text-xs text-secondary sm:mr-auto">Conversion runs locally in your browser; input is not sent to a conversion service.</p>
        <button type="button" onClick={process} disabled={busy || !input.trim()} aria-busy={busy} className="btn btn-primary min-h-11 px-6 text-sm disabled:opacity-60"><i className={`fa-solid ${busy ? 'fa-spinner fa-spin' : 'fa-wand-magic-sparkles'}`} aria-hidden="true" />{busy ? 'Converting…' : 'Convert'}</button>
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}
    </div>
  )
}
