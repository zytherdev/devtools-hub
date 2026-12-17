'use client'

import { useRef, useState } from 'react'
import { ToolPanel } from '@/app/components/ToolPanel'
import { HASH_ALGORITHMS, MAX_FILE_BYTES, MAX_INPUT_BYTES, verifyFileHash, verifyHash, type HashAlgorithm } from './logic'

type InputMode = 'text' | 'file'

export default function Tool() {
  const [mode, setMode] = useState<InputMode>('text')
  const [input, setInput] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [expectedDigest, setExpectedDigest] = useState('')
  const [algorithm, setAlgorithm] = useState<HashAlgorithm>('SHA-256')
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; message: string; digest?: string; algorithm?: HashAlgorithm } | null>(null)
  const [busy, setBusy] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const inputBytes = new TextEncoder().encode(input).byteLength
  const fileTooLarge = Boolean(file && file.size > MAX_FILE_BYTES)

  async function verify() {
    setFeedback(null)
    setBusy(true)
    try {
      const result = mode === 'file'
        ? await verifyFileHash(file as File, expectedDigest, algorithm)
        : await verifyHash(input, expectedDigest, algorithm)
      const subject = mode === 'file' ? `File “${file?.name}”` : 'Text'
      setFeedback({
        kind: 'success',
        message: result.matches ? `Match: ${subject} produces the expected digest.` : `No match: ${subject} does not produce the expected digest.`,
        digest: result.computedDigest,
        algorithm: result.algorithm,
      })
    } catch (error) {
      setFeedback({ kind: 'error', message: error instanceof Error ? error.message : 'Could not verify this digest.' })
    } finally {
      setBusy(false)
    }
  }

  function clear() {
    setInput('')
    setFile(null)
    if (fileInput.current) fileInput.current.value = ''
    setExpectedDigest('')
    setFeedback(null)
  }

  return (
    <div className="space-y-6">
      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-medium text-primary">What do you want to verify?</legend>
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-panel p-1 sm:inline-grid sm:min-w-72">
          {([['text', 'Text'], ['file', 'Local file']] as const).map(([value, label]) => (
            <label key={value} className={`flex min-h-10 cursor-pointer items-center justify-center rounded-lg px-4 py-2 text-sm font-medium transition focus-within:ring-2 focus-within:ring-border-focus ${mode === value ? 'bg-primary text-white' : 'text-primary hover:bg-hover'}`}>
              <input
                type="radio"
                name="hash-verifier-mode"
                value={value}
                checked={mode === value}
                disabled={busy}
                onChange={() => { setMode(value); setFeedback(null) }}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ToolPanel>
          {mode === 'text' ? (
            <>
              <label htmlFor="hash-verifier-input" className="mb-3 block font-medium text-primary">Text to verify</label>
              <textarea
                id="hash-verifier-input"
                value={input}
                disabled={busy}
                maxLength={MAX_INPUT_BYTES}
                onChange={event => { setInput(event.target.value); setFeedback(null) }}
                placeholder="Enter or paste the original text"
                spellCheck={false}
                className="min-h-56 w-full resize-y rounded-lg border border-border bg-input p-3 font-mono text-sm text-primary focus:outline-none focus:ring-2 focus:ring-border-focus"
                aria-describedby="hash-verifier-input-hint"
              />
              <p id="hash-verifier-input-hint" className="mt-2 text-xs text-secondary">
                UTF-8 input limit: 1 MiB ({inputBytes.toLocaleString()} bytes used).
              </p>
            </>
          ) : (
            <>
              <label htmlFor="hash-verifier-file" className="mb-3 block font-medium text-primary">File to verify</label>
              <input
                ref={fileInput}
                id="hash-verifier-file"
                type="file"
                disabled={busy}
                onChange={event => { setFile(event.target.files?.[0] ?? null); setFeedback(null) }}
                className="block min-h-12 w-full rounded-xl border border-border bg-input p-3 text-sm text-primary file:mr-3 file:rounded-lg file:border-0 file:bg-panel file:px-3 file:py-2 file:text-sm file:font-medium file:text-primary focus:outline-none focus:ring-2 focus:ring-border-focus"
                aria-describedby="hash-verifier-file-hint"
              />
              <p id="hash-verifier-file-hint" className="mt-3 text-xs text-secondary">
                Select a file up to 64 MiB. Its exact bytes are hashed in this browser; the file is not uploaded.
              </p>
              {file && (
                <p className={`mt-2 break-all text-sm ${fileTooLarge ? 'text-red-600 dark:text-red-300' : 'text-secondary'}`} role={fileTooLarge ? 'alert' : undefined}>
                  {file.name} · {file.size.toLocaleString()} bytes{fileTooLarge ? ' — exceeds the 64 MiB limit' : ''}
                </p>
              )}
            </>
          )}
        </ToolPanel>

        <ToolPanel>
          <label htmlFor="hash-verifier-digest" className="mb-3 block font-medium text-primary">Expected digest</label>
          <textarea
            id="hash-verifier-digest"
            value={expectedDigest}
            disabled={busy}
            maxLength={128}
            onChange={event => { setExpectedDigest(event.target.value); setFeedback(null) }}
            placeholder="Paste the expected hexadecimal digest"
            spellCheck={false}
            autoComplete="off"
            className="min-h-28 w-full resize-y rounded-lg border border-border bg-input p-3 font-mono text-sm text-primary focus:outline-none focus:ring-2 focus:ring-border-focus"
            aria-describedby="hash-verifier-digest-hint"
          />
          <p id="hash-verifier-digest-hint" className="mt-2 text-xs text-secondary">
            Use only hexadecimal characters, with no prefix or whitespace.
          </p>
          <label htmlFor="hash-verifier-algorithm" className="mb-2 mt-5 block text-sm font-medium text-primary">Algorithm</label>
          <select
            id="hash-verifier-algorithm"
            value={algorithm}
            disabled={busy}
            onChange={event => { setAlgorithm(event.target.value as HashAlgorithm); setFeedback(null) }}
            className="w-full rounded-lg border border-border bg-input p-2 text-sm text-primary focus:outline-none focus:ring-2 focus:ring-border-focus"
          >
            {HASH_ALGORITHMS.map(value => <option key={value} value={value}>{value}</option>)}
          </select>
          <p className="mt-2 text-xs text-secondary">MD5 is not supported. Verification runs locally with browser Web Crypto.</p>
        </ToolPanel>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void verify()}
          disabled={busy || (mode === 'file' && (!file || fileTooLarge))}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus"
        >
          <i className={`fas ${busy ? 'fa-spinner fa-spin' : 'fa-shield-halved'}`} aria-hidden="true" />
          {busy ? 'Verifying…' : 'Verify digest'}
        </button>
        <button type="button" onClick={clear} disabled={busy} className="flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-primary transition hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus">
          <i className="fas fa-eraser" aria-hidden="true" /> Clear
        </button>
      </div>

      {feedback && (
        <ToolPanel>
          <p role={feedback.kind === 'error' ? 'alert' : 'status'} className={`font-medium ${feedback.kind === 'error' ? 'text-red-600 dark:text-red-300' : 'text-primary'}`}>
            {feedback.message}
          </p>
          {feedback.digest && (
            <p className="mt-3 break-all font-mono text-sm text-secondary">
              Computed {feedback.algorithm} digest: {feedback.digest}
            </p>
          )}
        </ToolPanel>
      )}
    </div>
  )
}
