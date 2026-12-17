'use client'

import { useRef, useState } from 'react'
import { ToolPanel } from '@/app/components/ToolPanel'
import { tool } from './definition'
import { HASH_ALGORITHMS, MAX_INPUT_BYTES, runAll, type HashAlgorithm, type HashDigests } from './logic'

export default function Tool() {
  const [input, setInput] = useState('')
  const [digests, setDigests] = useState<HashDigests | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [copied, setCopied] = useState('')
  const operationId = useRef(0)
  const inputBytes = new TextEncoder().encode(input).byteLength
  const inputIsTooLarge = inputBytes > MAX_INPUT_BYTES

  function updateInput(value: string) {
    operationId.current += 1
    setBusy(false)
    setInput(value)
    setDigests(null)
    setError('')
    setStatus(value ? 'Input changed. Generate hashes again to update the results.' : '')
    setCopied('')
  }

  async function generate() {
    const currentOperation = ++operationId.current
    setBusy(true)
    setError('')
    setStatus('')
    setCopied('')
    try {
      const result = await runAll(input)
      if (operationId.current === currentOperation) {
        setDigests(result)
        setStatus('All three hashes were generated locally in your browser.')
      }
    } catch (cause) {
      if (operationId.current === currentOperation) {
        setDigests(null)
        setError(cause instanceof Error ? cause.message : 'Could not generate hashes.')
      }
    } finally {
      if (operationId.current === currentOperation) setBusy(false)
    }
  }

  async function copyDigest(label: HashAlgorithm | 'all') {
    if (!digests) return
    const value = label === 'all'
      ? HASH_ALGORITHMS.map(algorithm => `${algorithm}: ${digests[algorithm]}`).join('\n')
      : digests[label]
    try {
      await navigator.clipboard.writeText(value)
      setCopied(label)
      setError('')
    } catch {
      setError('Clipboard access was denied by this browser.')
      setCopied('')
    }
  }

  function clear() {
    operationId.current += 1
    setBusy(false)
    setInput('')
    setDigests(null)
    setError('')
    setStatus('Input and hashes cleared.')
    setCopied('')
  }

  return (
    <div className="space-y-4">
      <ToolPanel className="p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="hash-generator-input" className="text-sm font-semibold text-primary">Text to hash</label>
          <span className={`text-xs ${inputIsTooLarge ? 'text-red-600 dark:text-red-300' : 'text-secondary'}`}>
            {inputBytes.toLocaleString()} / {MAX_INPUT_BYTES.toLocaleString()} UTF-8 bytes
          </span>
        </div>
        <textarea
          id="hash-generator-input"
          value={input}
          onChange={event => updateInput(event.currentTarget.value)}
          onKeyDown={event => {
            if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
              event.preventDefault()
              if (!busy && !inputIsTooLarge) void generate()
            }
          }}
          spellCheck={false}
          aria-invalid={inputIsTooLarge || undefined}
          aria-describedby="hash-generator-hint hash-generator-feedback"
          placeholder="Type or paste text here…"
          className="min-h-52 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none"
        />
        <p id="hash-generator-hint" className="mt-2 text-xs leading-5 text-secondary">
          UTF-8 text is processed locally. Spaces, line breaks, and Unicode characters affect the result. Empty text is valid.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void generate()}
            disabled={busy || inputIsTooLarge}
            className="btn btn-primary min-h-10 px-4 text-sm disabled:cursor-not-allowed disabled:opacity-50"
          >
            <i className={`fa-solid ${busy ? 'fa-spinner fa-spin' : 'fa-fingerprint'}`} aria-hidden="true" />
            {busy ? 'Generating…' : 'Generate all hashes'}
          </button>
          <button type="button" onClick={() => updateInput(tool.exampleInput)} className="btn btn-outline min-h-10 text-sm">
            <i className="fa-solid fa-flask" aria-hidden="true" />Load example
          </button>
          <button type="button" onClick={clear} className="btn btn-outline min-h-10 text-sm">
            <i className="fa-solid fa-eraser" aria-hidden="true" />Clear
          </button>
        </div>
      </ToolPanel>

      <p id="hash-generator-feedback" role={error ? 'alert' : 'status'} aria-live={error ? 'assertive' : 'polite'} aria-atomic="true" className={`min-h-6 text-sm ${error ? 'text-red-600 dark:text-red-300' : 'text-secondary'}`}>
        {error || status || (inputIsTooLarge ? 'Text exceeds the 1 MiB UTF-8 input limit.' : 'Choose Generate all hashes to calculate SHA-256, SHA-384, and SHA-512.')}
      </p>

      {digests && (
        <section aria-labelledby="hash-generator-results-heading" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="hash-generator-results-heading" className="text-base font-semibold text-primary">Generated hashes</h2>
            <button type="button" onClick={() => void copyDigest('all')} className="btn btn-outline min-h-10 text-sm">
              <i className={`fa-solid ${copied === 'all' ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />
              {copied === 'all' ? 'Copied all' : 'Copy all'}
            </button>
          </div>
          <div className="grid gap-3">
            {HASH_ALGORITHMS.map(algorithm => (
              <ToolPanel key={algorithm} className="min-w-0 p-4 sm:p-5">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-primary">{algorithm}</h3>
                  <button
                    type="button"
                    onClick={() => void copyDigest(algorithm)}
                    aria-label={`Copy ${algorithm} digest`}
                    className="btn btn-outline min-h-9 px-3 text-xs"
                  >
                    <i className={`fa-solid ${copied === algorithm ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />
                    {copied === algorithm ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <output aria-label={`${algorithm} digest`} className="block break-all rounded-lg border border-border bg-input-readonly p-3 font-mono text-xs leading-5 text-primary sm:text-sm">
                  {digests[algorithm]}
                </output>
              </ToolPanel>
            ))}
          </div>
          <p role="status" aria-live="polite" className="min-h-5 text-xs text-secondary">{copied ? 'Digest copied to clipboard.' : ''}</p>
        </section>
      )}

      <p className="text-xs leading-5 text-secondary">Only SHA-2 digests are offered. These are not password hashes or keyed message authentication codes. Input is not sent to a server.</p>
    </div>
  )
}
