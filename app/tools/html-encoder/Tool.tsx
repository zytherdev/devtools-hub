'use client'

import { useState } from 'react'
import { run } from './logic'

type Operation = 'encode' | 'decode'
type EntityStyle = 'named' | 'decimal' | 'hex'

export default function Tool() {
  const [operation, setOperation] = useState<Operation>('encode')
  const [entityStyle, setEntityStyle] = useState<EntityStyle>('named')
  const [encodeNonAscii, setEncodeNonAscii] = useState(false)
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  function convert(nextOperation = operation) {
    setError('')
    setCopied(false)
    try {
      setOutput(run(input, {
        operation: nextOperation,
        entityStyle: nextOperation === 'encode' ? entityStyle : 'named',
        encodeNonAscii: String(nextOperation === 'encode' && encodeNonAscii),
      }))
    } catch (cause) {
      setOutput('')
      setError(cause instanceof Error ? cause.message : 'Could not convert these HTML entities.')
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

  function clear() {
    setInput('')
    setOutput('')
    setError('')
    setCopied(false)
  }

  function swap() {
    setInput(output)
    setOutput('')
    setOperation(current => current === 'encode' ? 'decode' : 'encode')
    setError('')
    setCopied(false)
  }

  return (
    <div>
      <div className="tool-panel mb-4 flex flex-col gap-4 p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5">
        <div className="w-full sm:max-w-xs">
          <label htmlFor="html-encoder-operation" className="mb-1.5 block text-sm font-medium text-primary">Action</label>
          <select
            id="html-encoder-operation"
            value={operation}
            onChange={event => { setOperation(event.target.value as Operation); setOutput(''); setError('') }}
            className="min-h-11 w-full rounded-lg border border-border bg-input px-3 text-sm text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-[#595be7]"
          >
            <option value="encode">Encode text to HTML entities</option>
            <option value="decode">Decode HTML entities to text</option>
          </select>
        </div>
        <div className="flex flex-col gap-3 sm:items-end">
          <div className="w-full sm:w-56">
            <label htmlFor="html-encoder-style" className="mb-1.5 block text-sm font-medium text-primary">Entity style</label>
            <select
              id="html-encoder-style"
              value={entityStyle}
              disabled={operation === 'decode'}
              onChange={event => { setEntityStyle(event.target.value as EntityStyle); setOutput('') }}
              className="min-h-11 w-full rounded-lg border border-border bg-input px-3 text-sm text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-[#595be7] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="named">Named (&amp;lt;)</option>
              <option value="decimal">Decimal numeric (&#60;)</option>
              <option value="hex">Hexadecimal numeric (&#x3C;)</option>
            </select>
          </div>
          <label className={`flex min-h-6 items-center gap-2 text-sm text-secondary ${operation === 'decode' ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}>
            <input
              type="checkbox"
              checked={encodeNonAscii}
              disabled={operation === 'decode'}
              onChange={event => { setEncodeNonAscii(event.target.checked); setOutput('') }}
              className="h-4 w-4 rounded border-border accent-[#595be7] focus-visible:ring-2 focus-visible:ring-[#595be7]"
            />
            Encode non-ASCII characters too
          </label>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_auto_1fr] lg:items-center">
        <section className="tool-panel p-4 sm:p-5" aria-labelledby="html-encoder-input-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <label id="html-encoder-input-heading" htmlFor="html-encoder-input" className="text-sm font-semibold text-primary">
              {operation === 'encode' ? 'Plain text' : 'HTML entities'}
            </label>
            <span className="text-xs text-secondary">{input.length.toLocaleString()} characters</span>
          </div>
          <textarea
            id="html-encoder-input"
            value={input}
            onChange={event => { setInput(event.target.value); setOutput(''); setError(''); setCopied(false) }}
            spellCheck={false}
            placeholder={operation === 'encode' ? 'Type or paste text to encode…' : 'Paste HTML character references to decode…'}
            onKeyDown={event => {
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                event.preventDefault()
                convert()
              }
            }}
            className="min-h-64 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#595be7]"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-secondary">Ctrl/⌘ + Enter to convert</span>
            <button type="button" onClick={clear} className="text-xs text-secondary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#595be7]">Clear</button>
          </div>
        </section>

        <div className="flex flex-row justify-center gap-2 lg:flex-col">
          <button type="button" onClick={() => convert()} className="btn btn-primary min-h-11 flex-1 px-5 text-sm lg:flex-none">
            <i className="fa-solid fa-arrow-right-arrow-left" aria-hidden="true" />Convert
          </button>
          <button type="button" onClick={swap} disabled={!output} aria-label="Use output as input and reverse the action" className="btn btn-outline min-h-11 px-4 text-sm disabled:cursor-not-allowed disabled:opacity-40">
            <i className="fa-solid fa-right-left" aria-hidden="true" /><span className="lg:hidden">Reverse</span>
          </button>
        </div>

        <section className="tool-panel p-4 sm:p-5" aria-labelledby="html-encoder-output-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <label id="html-encoder-output-heading" htmlFor="html-encoder-output" className="text-sm font-semibold text-primary">
              {operation === 'encode' ? 'HTML entities' : 'Decoded text'}
            </label>
            <span className="text-xs text-secondary" aria-live="polite">{output ? `${output.length.toLocaleString()} characters` : 'Result appears here'}</span>
          </div>
          <textarea
            id="html-encoder-output"
            value={output}
            readOnly
            spellCheck={false}
            placeholder="Your converted result will appear here…"
            className="min-h-64 w-full resize-y rounded-xl border border-border bg-input-readonly p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-[#595be7]"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={copyOutput} disabled={!output} className="btn btn-outline text-sm disabled:cursor-not-allowed disabled:opacity-40">
              <i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied ? 'Copied' : 'Copy result'}
            </button>
          </div>
        </section>
      </div>

      <p className="mt-4 text-xs leading-5 text-secondary">Text conversion only; this tool does not parse or sanitize HTML. Decoding supports decimal and hexadecimal references plus a curated set of common named references.</p>
      {error && <p role="alert" className="mt-4 rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}
    </div>
  )
}
